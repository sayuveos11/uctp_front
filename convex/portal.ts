import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

type SessionContext = {
  session: Doc<"sessions">;
  user: Doc<"users">;
  company: Doc<"companies"> | null;
};

function sortByNewest<T extends { createdAt: number }>(items: T[]) {
  return [...items].sort((left, right) => right.createdAt - left.createdAt);
}

async function getSessionContext(
  ctx: any,
  sessionTokenHash: string,
): Promise<SessionContext | null> {
  const session = await ctx.db
    .query("sessions")
    .withIndex("by_token_hash", (q: any) => q.eq("tokenHash", sessionTokenHash))
    .unique();

  if (!session || session.expiresAt <= Date.now()) {
    return null;
  }

  const user = await ctx.db.get(session.userId);
  if (!user || user.status !== "active" || !user.role) {
    return null;
  }

  const company = user.companyId ? await ctx.db.get(user.companyId) : null;
  return { session, user, company };
}

function requireRole(
  role: Doc<"users">["role"],
  allowed: Array<NonNullable<Doc<"users">["role"]>>,
) {
  if (!role || !allowed.includes(role)) {
    throw new Error("You are not authorized to perform this operation.");
  }
}

export const getDashboardSnapshot = query({
  args: { sessionTokenHash: v.string() },
  handler: async (ctx, { sessionTokenHash }) => {
    const context = await getSessionContext(ctx, sessionTokenHash);
    if (!context) {
      return null;
    }

    const { user, company } = context;
    const companyDocs = await ctx.db.query("companies").collect();
    const companyById = new Map(companyDocs.map((item) => [item._id, item]));
    const userDocs = await ctx.db.query("users").collect();
    const userById = new Map(userDocs.map((item) => [item._id, item]));
    const requestDocs = await ctx.db.query("containerRequests").collect();
    const bulkDocs = await ctx.db.query("bulkOperations").collect();
    const strippingDocs = await ctx.db.query("strippingOperations").collect();
    const railwayDocs = await ctx.db.query("railwayOperations").collect();

    const companies = companyDocs
      .filter((item) => item.active)
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((item) => ({
        id: item._id,
        name: item.name,
        code: item.code ?? null,
      }));

    const requests = sortByNewest(requestDocs).map((request) => ({
      id: request._id,
      containerNumber: request.containerNumber,
      containerSize: request.containerSize,
      cargoDescription: request.cargoDescription,
      transportMode: request.transportMode,
      eta: request.eta ?? null,
      notes: request.notes ?? null,
      status: request.status,
      approvalNote: request.approvalNote ?? null,
      createdAt: request.createdAt,
      approvedAt: request.approvedAt ?? null,
      companyName: request.companyId
        ? companyById.get(request.companyId)?.name ?? "Unassigned company"
        : "Unassigned company",
      requestedByName:
        userById.get(request.requestedBy)?.fullName ?? "Unknown operator",
      requestedById: request.requestedBy,
    }));

    const baseSnapshot = {
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        companyName: company?.name ?? null,
      },
      companies,
    };

    if (user.role === "client") {
      const ownRequests = requests
        .filter((request) => request.requestedById === user._id)
        .map(({ requestedById: _requestedById, ...request }) => request);

      return {
        ...baseSnapshot,
        role: "client" as const,
        stats: {
          awaiting: ownRequests.filter((request) => request.status === "pending")
            .length,
          approved: ownRequests.filter(
            (request) => request.status === "approved",
          ).length,
          company: company?.name ?? "Assignment pending",
          lastUpdate: ownRequests[0]?.createdAt ?? null,
        },
        requests: ownRequests,
      };
    }

    if (user.role === "clerk") {
      return {
        ...baseSnapshot,
        role: "clerk" as const,
        stats: {
          pendingApprovals: requests.filter(
            (request) => request.status === "pending",
          ).length,
          bulkLogs: bulkDocs.length,
          stripJobs: strippingDocs.length,
          railPlans: railwayDocs.length,
        },
        pendingRequests: requests
          .filter((request) => request.status === "pending")
          .map(({ requestedById: _requestedById, ...request }) => request),
        bulkOperations: sortByNewest(bulkDocs).slice(0, 6).map((record) => ({
          id: record._id,
          reference: record.reference,
          companyName: record.companyId
            ? companyById.get(record.companyId)?.name ?? "Unassigned company"
            : "Unassigned company",
          createdAt: record.createdAt,
          containerCount: record.containerNumbers.length,
          note: record.note ?? null,
        })),
        strippingOperations: sortByNewest(strippingDocs)
          .slice(0, 6)
          .map((record) => ({
            id: record._id,
            containerNumber: record.containerNumber,
            cargoCondition: record.cargoCondition,
            railReference: record.railReference ?? null,
            companyName: record.companyId
              ? companyById.get(record.companyId)?.name ?? "Unassigned company"
              : "Unassigned company",
            createdAt: record.createdAt,
          })),
        railwayOperations: sortByNewest(railwayDocs)
          .slice(0, 6)
          .map((record) => ({
            id: record._id,
            containerNumber: record.containerNumber,
            wagonNumber: record.wagonNumber,
            destination: record.destination,
            departureWindow: record.departureWindow,
            companyName: record.companyId
              ? companyById.get(record.companyId)?.name ?? "Unassigned company"
              : "Unassigned company",
            createdAt: record.createdAt,
          })),
      };
    }

    return {
      ...baseSnapshot,
      role: "administrator" as const,
      stats: {
        pendingUsers: userDocs.filter((member) => member.status === "pending")
          .length,
        activeCompanies: companies.length,
        activeUsers: userDocs.filter((member) => member.status === "active")
          .length,
        openRequests: requests.filter((request) => request.status === "pending")
          .length,
      },
      pendingUsers: sortByNewest(
        userDocs.filter((member) => member.status === "pending"),
      ).map((member) => ({
        id: member._id,
        fullName: member.fullName,
        email: member.email,
        requestedCompanyName: member.requestedCompanyName ?? null,
        createdAt: member.createdAt,
      })),
      teamMembers: sortByNewest(
        userDocs.filter((member) => member.status === "active"),
      ).map((member) => ({
        id: member._id,
        fullName: member.fullName,
        email: member.email,
        role: member.role ?? "client",
        companyName: member.companyId
          ? companyById.get(member.companyId)?.name ?? "Unassigned company"
          : null,
        createdAt: member.createdAt,
      })),
    };
  },
});

export const submitContainerRequest = mutation({
  args: {
    sessionTokenHash: v.string(),
    containerNumber: v.string(),
    containerSize: v.string(),
    cargoDescription: v.string(),
    transportMode: v.union(v.literal("truck"), v.literal("railway")),
    eta: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const context = await getSessionContext(ctx, args.sessionTokenHash);
    if (!context) {
      throw new Error("Your session has expired. Please log in again.");
    }

    requireRole(context.user.role, ["client"]);

    return await ctx.db.insert("containerRequests", {
      containerNumber: args.containerNumber.trim().toUpperCase(),
      containerSize: args.containerSize,
      cargoDescription: args.cargoDescription.trim(),
      transportMode: args.transportMode,
      eta: args.eta?.trim() || undefined,
      notes: args.notes?.trim() || undefined,
      status: "pending",
      requestedBy: context.user._id,
      companyId: context.user.companyId,
      createdAt: Date.now(),
    });
  },
});

export const approveContainerRequest = mutation({
  args: {
    sessionTokenHash: v.string(),
    requestId: v.id("containerRequests"),
    approvalNote: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const context = await getSessionContext(ctx, args.sessionTokenHash);
    if (!context) {
      throw new Error("Your session has expired. Please log in again.");
    }

    requireRole(context.user.role, ["administrator", "clerk"]);

    const request = await ctx.db.get(args.requestId);
    if (!request) {
      throw new Error("That container request no longer exists.");
    }

    await ctx.db.patch(args.requestId, {
      status: "approved",
      approvalNote: args.approvalNote?.trim() || undefined,
      approvedBy: context.user._id,
      approvedAt: Date.now(),
    });

    return { ok: true };
  },
});

export const recordBulkOperation = mutation({
  args: {
    sessionTokenHash: v.string(),
    companyId: v.optional(v.id("companies")),
    reference: v.string(),
    containerNumbers: v.array(v.string()),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const context = await getSessionContext(ctx, args.sessionTokenHash);
    if (!context) {
      throw new Error("Your session has expired. Please log in again.");
    }

    requireRole(context.user.role, ["administrator", "clerk"]);

    return await ctx.db.insert("bulkOperations", {
      reference: args.reference.trim().toUpperCase(),
      containerNumbers: args.containerNumbers.map((number) =>
        number.trim().toUpperCase(),
      ),
      note: args.note?.trim() || undefined,
      createdBy: context.user._id,
      companyId: args.companyId,
      createdAt: Date.now(),
    });
  },
});

export const recordStrippingOperation = mutation({
  args: {
    sessionTokenHash: v.string(),
    companyId: v.optional(v.id("companies")),
    containerNumber: v.string(),
    cargoCondition: v.string(),
    railReference: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const context = await getSessionContext(ctx, args.sessionTokenHash);
    if (!context) {
      throw new Error("Your session has expired. Please log in again.");
    }

    requireRole(context.user.role, ["administrator", "clerk"]);

    return await ctx.db.insert("strippingOperations", {
      containerNumber: args.containerNumber.trim().toUpperCase(),
      cargoCondition: args.cargoCondition.trim(),
      railReference: args.railReference?.trim().toUpperCase() || undefined,
      notes: args.notes?.trim() || undefined,
      createdBy: context.user._id,
      companyId: args.companyId,
      createdAt: Date.now(),
    });
  },
});

export const recordRailwayOperation = mutation({
  args: {
    sessionTokenHash: v.string(),
    companyId: v.optional(v.id("companies")),
    containerNumber: v.string(),
    wagonNumber: v.string(),
    destination: v.string(),
    departureWindow: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const context = await getSessionContext(ctx, args.sessionTokenHash);
    if (!context) {
      throw new Error("Your session has expired. Please log in again.");
    }

    requireRole(context.user.role, ["administrator", "clerk"]);

    return await ctx.db.insert("railwayOperations", {
      containerNumber: args.containerNumber.trim().toUpperCase(),
      wagonNumber: args.wagonNumber.trim().toUpperCase(),
      destination: args.destination.trim(),
      departureWindow: args.departureWindow.trim(),
      notes: args.notes?.trim() || undefined,
      createdBy: context.user._id,
      companyId: args.companyId,
      createdAt: Date.now(),
    });
  },
});

export const createCompany = mutation({
  args: {
    sessionTokenHash: v.string(),
    name: v.string(),
    code: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const context = await getSessionContext(ctx, args.sessionTokenHash);
    if (!context) {
      throw new Error("Your session has expired. Please log in again.");
    }

    requireRole(context.user.role, ["administrator"]);

    const companies = await ctx.db.query("companies").collect();
    const existing =
      companies.find((company) => company.name === args.name.trim()) ?? null;

    if (existing) {
      throw new Error("That company already exists.");
    }

    return await ctx.db.insert("companies", {
      name: args.name.trim(),
      code: args.code?.trim().toUpperCase() || undefined,
      active: true,
      createdAt: Date.now(),
    });
  },
});

export const approveUser = mutation({
  args: {
    sessionTokenHash: v.string(),
    userId: v.id("users"),
    role: v.union(v.literal("client"), v.literal("clerk")),
    companyId: v.id("companies"),
  },
  handler: async (ctx, args) => {
    const context = await getSessionContext(ctx, args.sessionTokenHash);
    if (!context) {
      throw new Error("Your session has expired. Please log in again.");
    }

    requireRole(context.user.role, ["administrator"]);

    const user = await ctx.db.get(args.userId);
    const company = await ctx.db.get(args.companyId);

    if (!user) {
      throw new Error("The selected user no longer exists.");
    }

    if (!company) {
      throw new Error("The selected company no longer exists.");
    }

    await ctx.db.patch(args.userId, {
      status: "active",
      role: args.role,
      companyId: args.companyId,
      approvedAt: Date.now(),
      approvedBy: context.user._id,
    });

    return { ok: true };
  },
});


