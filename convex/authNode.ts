"use node";

import { action } from "./_generated/server";
import type { ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

type Role = "administrator" | "client" | "clerk";

type RegisterArgs = {
  fullName: string;
  email: string;
  password: string;
  requestedCompanyName?: string;
};

type RegisterResult = {
  status: "pending" | "active";
  message: string;
};

type LoginArgs = {
  email: string;
  password: string;
};

type AuthUser = {
  _id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  status: "pending" | "active";
  role?: Role;
};

type LoginResult = {
  expiresAt: number;
  sessionToken: string;
  user: {
    fullName: string;
    role: Role;
  };
};

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const digest = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${digest}`;
}

function verifyPassword(password: string, storedHash: string) {
  const [salt, digest] = storedHash.split(":");
  if (!salt || !digest) {
    return false;
  }
  const computedDigest = scryptSync(password, salt, 64);
  const originalDigest = Buffer.from(digest, "hex");
  if (computedDigest.length !== originalDigest.length) {
    return false;
  }
  return timingSafeEqual(computedDigest, originalDigest);
}

function hashSessionToken(sessionToken: string) {
  return createHash("sha256").update(sessionToken).digest("hex");
}

export const registerUser: any = action({
  args: {
    fullName: v.string(),
    email: v.string(),
    password: v.string(),
    requestedCompanyName: v.optional(v.string()),
  },
  handler: async (
    ctx: ActionCtx,
    args: RegisterArgs,
  ): Promise<RegisterResult> => {
    const email = normalizeEmail(args.email);
    const existingUser = (await ctx.runQuery(internal.auth.getUserByEmail, {
      email,
    })) as AuthUser | null;

    if (existingUser) {
      throw new Error("An account with that email already exists.");
    }

    const hasAdministrator = (await ctx.runQuery(
      internal.auth.hasActiveAdministrator,
      {},
    )) as boolean;

    await ctx.runMutation(internal.auth.insertUser, {
      fullName: args.fullName.trim(),
      email,
      requestedCompanyName: args.requestedCompanyName?.trim() || undefined,
      passwordHash: hashPassword(args.password),
      status: hasAdministrator ? "pending" : "active",
      role: hasAdministrator ? undefined : "administrator",
    });

    return {
      status: hasAdministrator ? "pending" : "active",
      message: hasAdministrator
        ? "Registration received. An administrator still needs to approve your role and company."
        : "Administrator profile created. You can log in right away.",
    };
  },
});

export const loginUser: any = action({
  args: {
    email: v.string(),
    password: v.string(),
  },
  handler: async (
    ctx: ActionCtx,
    args: LoginArgs,
  ): Promise<LoginResult> => {
    const email = normalizeEmail(args.email);
    const user = (await ctx.runQuery(internal.auth.getUserByEmail, {
      email,
    })) as AuthUser | null;

    if (!user || !verifyPassword(args.password, user.passwordHash)) {
      throw new Error("Invalid email or password.");
    }

    if (user.status !== "active" || !user.role) {
      throw new Error(
        "Your registration is still pending administrator approval.",
      );
    }

    const sessionToken = randomBytes(32).toString("hex");
    const expiresAt = Date.now() + SESSION_DURATION_MS;

    await ctx.runMutation(internal.auth.createSession, {
      userId: user._id as never,
      tokenHash: hashSessionToken(sessionToken),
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

