import {
  internalMutation,
  internalQuery,
  mutation,
} from "./_generated/server";
import type { DatabaseReader, DatabaseWriter } from "./_generated/server";
import { v } from "convex/values";

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const PASSWORD_ITERATIONS = 120_000;
const textEncoder = new TextEncoder();

type Role = "administrator" | "client" | "clerk";
type UserStatus = "pending" | "active";

type InsertUserArgs = {
  fullName: string;
  email: string;
  requestedCompanyName?: string;
  passwordHash: string;
  status: UserStatus;
  role?: Role;
};

type SessionArgs = {
  userId: any;
  tokenHash: string;
  expiresAt: number;
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex: string) {
  const output = new Uint8Array(hex.length / 2);

  for (let index = 0; index < output.length; index += 1) {
    output[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }

  return output;
}

function secureEqualHex(left: string, right: string) {
  if (left.length !== right.length) {
    return false;
  }

  const leftBytes = hexToBytes(left);
  const rightBytes = hexToBytes(right);
  let difference = 0;

  for (let index = 0; index < leftBytes.length; index += 1) {
    difference |= leftBytes[index]! ^ rightBytes[index]!;
  }

  return difference === 0;
}

function randomHex(byteLength: number) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

async function derivePasswordDigest(
  password: string,
  saltHex: string,
  iterations: number,
) {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    textEncoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const digest = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: hexToBytes(saltHex),
      iterations,
    },
    keyMaterial,
    256,
  );

  return bytesToHex(new Uint8Array(digest));
}

async function hashPassword(password: string) {
  const salt = randomHex(16);
  const digest = await derivePasswordDigest(password, salt, PASSWORD_ITERATIONS);
  return `${PASSWORD_ITERATIONS}:${salt}:${digest}`;
}

async function verifyPassword(password: string, storedHash: string) {
  const [iterationsText, salt, digest] = storedHash.split(":");
  const iterations = Number.parseInt(iterationsText ?? "", 10);

  if (!salt || !digest || !Number.isFinite(iterations) || iterations <= 0) {
    return false;
  }

  const computedDigest = await derivePasswordDigest(password, salt, iterations);
  return secureEqualHex(computedDigest, digest);
}

async function hashSessionToken(sessionToken: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    textEncoder.encode(sessionToken),
  );
  return bytesToHex(new Uint8Array(digest));
}

async function findUserByEmail(
  db: DatabaseReader | DatabaseWriter,
  email: string,
) {
  return await db
    .query("users")
    .withIndex("by_email", (query) => query.eq("email", email))
    .unique();
}

async function hasAdministrator(db: DatabaseReader | DatabaseWriter) {
  const activeUsers = await db
    .query("users")
    .withIndex("by_status", (query) => query.eq("status", "active"))
    .collect();

  return activeUsers.some((user) => user.role === "administrator");
}

async function insertUserRecord(db: DatabaseWriter, args: InsertUserArgs) {
  const createdAt = Date.now();

  return await db.insert("users", {
    ...args,
    createdAt,
    approvedAt: args.status === "active" ? createdAt : undefined,
  });
}

async function upsertSessionRecord(db: DatabaseWriter, args: SessionArgs) {
  const now = Date.now();
  const existing = await db
    .query("sessions")
    .withIndex("by_token_hash", (query) => query.eq("tokenHash", args.tokenHash))
    .unique();

  if (existing) {
    await db.patch(existing._id, {
      userId: args.userId,
      lastSeenAt: now,
      expiresAt: args.expiresAt,
    });
    return existing._id;
  }

  return await db.insert("sessions", {
    userId: args.userId,
    tokenHash: args.tokenHash,
    createdAt: now,
    lastSeenAt: now,
    expiresAt: args.expiresAt,
  });
}

export const registerUser = mutation({
  args: {
    fullName: v.string(),
    email: v.string(),
    password: v.string(),
    requestedCompanyName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const email = normalizeEmail(args.email);
    const existingUser = await findUserByEmail(ctx.db, email);

    if (existingUser) {
      throw new Error("An account with that email already exists.");
    }

    const hasActiveAdministrator = await hasAdministrator(ctx.db);
    const status: UserStatus = hasActiveAdministrator ? "pending" : "active";
    const role: Role | undefined = hasActiveAdministrator
      ? undefined
      : "administrator";

    await insertUserRecord(ctx.db, {
      fullName: args.fullName.trim(),
      email,
      requestedCompanyName: args.requestedCompanyName?.trim() || undefined,
      passwordHash: await hashPassword(args.password),
      status,
      role,
    });

    return {
      status,
      message: hasActiveAdministrator
        ? "Registration received. An administrator still needs to approve your role and company."
        : "Administrator profile created. You can log in right away.",
    };
  },
});

export const loginUser = mutation({
  args: {
    email: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    const email = normalizeEmail(args.email);
    const user = await findUserByEmail(ctx.db, email);

    if (!user || !(await verifyPassword(args.password, user.passwordHash))) {
      throw new Error("Invalid email or password.");
    }

    if (user.status !== "active" || !user.role) {
      throw new Error(
        "Your registration is still pending administrator approval.",
      );
    }

    const sessionToken = randomHex(32);
    const expiresAt = Date.now() + SESSION_DURATION_MS;

    await upsertSessionRecord(ctx.db, {
      userId: user._id,
      tokenHash: await hashSessionToken(sessionToken),
      expiresAt,
    });

    return {
      expiresAt,
      sessionToken,
      user: {
        fullName: user.fullName,
        role: user.role,
      },
    };
  },
});

export const getUserByEmail = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    return await findUserByEmail(ctx.db, email);
  },
});

export const hasActiveAdministrator = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await hasAdministrator(ctx.db);
  },
});

export const insertUser = internalMutation({
  args: {
    fullName: v.string(),
    email: v.string(),
    requestedCompanyName: v.optional(v.string()),
    passwordHash: v.string(),
    status: v.union(v.literal("pending"), v.literal("active")),
    role: v.optional(
      v.union(
        v.literal("administrator"),
        v.literal("client"),
        v.literal("clerk"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    return await insertUserRecord(ctx.db, args);
  },
});

export const createSession = internalMutation({
  args: {
    userId: v.id("users"),
    tokenHash: v.string(),
    expiresAt: v.number(),
  },
  handler: async (ctx, args) => {
    return await upsertSessionRecord(ctx.db, args);
  },
});

export const invalidateSession = mutation({
  args: { sessionTokenHash: v.string() },
  handler: async (ctx, { sessionTokenHash }) => {
    const session = await ctx.db
      .query("sessions")
      .withIndex("by_token_hash", (query) =>
        query.eq("tokenHash", sessionTokenHash),
      )
      .unique();

    if (session) {
      await ctx.db.delete(session._id);
    }

    return { ok: true };
  },
});
