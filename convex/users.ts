import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getUserIdFromToken } from "./utils/auth";

// Helper to resolve clerk subject id from ctx.auth
async function resolveClerkId(ctx: any): Promise<string | null> {
  try {
    const auth = ctx.auth;
    if (!auth) return null;
    if (typeof auth === "string") return getUserIdFromToken(auth);
    if (typeof auth === "object") {
      if (typeof auth.getUserIdentity === "function") {
        try {
          const identity = await auth.getUserIdentity();
          if (identity) return identity.subject || identity.userId || identity.sub || null;
        } catch (e) {
          // ignore
        }
      }
      if (auth.userId) return auth.userId;
      if (auth.token && typeof auth.token === "string") return getUserIdFromToken(auth.token);
    }
    return null;
  } catch (e) {
    return null;
  }
}

export const createUserIfNotExists = mutation({
  args: {
    clerkId: v.string(),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    image: v.optional(v.string()),
  },
  handler: async (ctx, { clerkId, email, name, image }) => {
    // check existing by clerkId
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
      .first();

    if (existing) return existing;

    const now = Date.now();
    const id = await ctx.db.insert("users", {
      clerkId,
      email: email || undefined,
      name: name || undefined,
      image: image || undefined,
      createdAt: now,
      updatedAt: now,
    });

    const inserted = await ctx.db.get(id);
    return inserted;
  },
});

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const clerkId = await resolveClerkId(ctx);
    if (!clerkId) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
      .first();

    return user || null;
  },
});

export const getUserById = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    const user = await ctx.db.get(userId);
    return user || null;
  },
});

export const getUserByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx, { clerkId }) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q: any) => q.eq("clerkId", clerkId))
      .first();
    return user || null;
  },
});
