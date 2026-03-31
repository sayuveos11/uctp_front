import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  companies: defineTable({
    name: v.string(),
    code: v.optional(v.string()),
    active: v.boolean(),
    createdAt: v.number(),
  }).index("by_name", ["name"]),

  users: defineTable({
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
    companyId: v.optional(v.id("companies")),
    createdAt: v.number(),
    approvedAt: v.optional(v.number()),
    approvedBy: v.optional(v.id("users")),
  })
    .index("by_email", ["email"])
    .index("by_status", ["status"])
    .index("by_company", ["companyId"]),

  sessions: defineTable({
    tokenHash: v.string(),
    userId: v.id("users"),
    createdAt: v.number(),
    lastSeenAt: v.number(),
    expiresAt: v.number(),
  })
    .index("by_token_hash", ["tokenHash"])
    .index("by_user", ["userId"])
    .index("by_expires_at", ["expiresAt"]),

  containerRequests: defineTable({
    containerNumber: v.string(),
    containerSize: v.string(),
    cargoDescription: v.string(),
    transportMode: v.union(v.literal("truck"), v.literal("railway")),
    eta: v.optional(v.string()),
    notes: v.optional(v.string()),
    status: v.union(v.literal("pending"), v.literal("approved")),
    approvalNote: v.optional(v.string()),
    requestedBy: v.id("users"),
    companyId: v.optional(v.id("companies")),
    createdAt: v.number(),
    approvedAt: v.optional(v.number()),
    approvedBy: v.optional(v.id("users")),
  })
    .index("by_status", ["status"])
    .index("by_requester", ["requestedBy"])
    .index("by_company", ["companyId"])
    .index("by_container_number", ["containerNumber"]),

  bulkOperations: defineTable({
    reference: v.string(),
    containerNumbers: v.array(v.string()),
    note: v.optional(v.string()),
    createdBy: v.id("users"),
    companyId: v.optional(v.id("companies")),
    createdAt: v.number(),
  })
    .index("by_created_by", ["createdBy"])
    .index("by_company", ["companyId"]),

  strippingOperations: defineTable({
    containerNumber: v.string(),
    cargoCondition: v.string(),
    railReference: v.optional(v.string()),
    notes: v.optional(v.string()),
    createdBy: v.id("users"),
    companyId: v.optional(v.id("companies")),
    createdAt: v.number(),
  })
    .index("by_created_by", ["createdBy"])
    .index("by_company", ["companyId"]),

  railwayOperations: defineTable({
    containerNumber: v.string(),
    wagonNumber: v.string(),
    destination: v.string(),
    departureWindow: v.string(),
    notes: v.optional(v.string()),
    createdBy: v.id("users"),
    companyId: v.optional(v.id("companies")),
    createdAt: v.number(),
  })
    .index("by_created_by", ["createdBy"])
    .index("by_company", ["companyId"]),
});
