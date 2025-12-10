// convex/comments.ts
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Add a comment
export const add = mutation({
  args: {
    cardId: v.id("cards"),
    userId: v.optional(v.string()),
    userName: v.optional(v.string()),
    userImage: v.optional(v.string()),
    text: v.string(),
    attachmentId: v.optional(v.string()),
    gifUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("comments", {
      cardId: args.cardId,
      userId: args.userId ?? "anonymous",
      userName: args.userName ?? "Guest",
      userImage: args.userImage ?? undefined,
      text: args.text,
      attachmentId: args.attachmentId ?? undefined,
      gifUrl: args.gifUrl ?? undefined,
      createdAt: Date.now(),
    });
  },
});

// List comments by card
export const getByCard = query({
  args: { cardId: v.id("cards") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("comments")
      .withIndex("by_card", (q) => q.eq("cardId", args.cardId))
      .order("asc")
      .collect();
  },
});

// Edit comment
export const edit = mutation({
  args: { id: v.id("comments"), text: v.string() },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, {
      text: args.text,
      editedAt: Date.now(),
    });
  },
});

// Delete comment
export const remove = mutation({
  args: { id: v.id("comments") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
  },
});