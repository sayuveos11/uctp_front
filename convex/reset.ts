import { mutation } from "./_generated/server";
import { v } from "convex/values";

const TABLES = [
  "sessions",
  "containerRequests",
  "bulkOperations",
  "strippingOperations",
  "railwayOperations",
  "users",
  "companies",
] as const;

export const wipeAllData = mutation({
  args: {
    confirmation: v.string(),
  },
  handler: async (ctx, args) => {
    if (args.confirmation !== "RESET_LOCAL_DB") {
      throw new Error("Reset confirmation did not match.");
    }

    let deleted = 0;

    for (const table of TABLES) {
      const docs = await ctx.db.query(table).collect();
      for (const doc of docs) {
        await ctx.db.delete(doc._id);
        deleted += 1;
      }
    }

    return {
      ok: true,
      deleted,
      tables: TABLES,
    };
  },
});
