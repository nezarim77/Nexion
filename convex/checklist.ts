import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// GET CHECKLISTS BY CARD
export const getByCard = query({
  args: { cardId: v.id("cards") },
  handler: async (ctx, { cardId }) => {
    return await ctx.db
      .query("checklists")
      .withIndex("by_cardId", (q) => q.eq("cardId", cardId))
      .order("asc")
      .collect();
  },
});

// CREATE CHECKLIST
export const create = mutation({
  args: { cardId: v.id("cards"), title: v.string() },
  handler: async (ctx, { cardId, title }) => {
    return await ctx.db.insert("checklists", {
      cardId,
      title,
      createdAt: Date.now(),
    });
  },
});

// UPDATE CHECKLIST TITLE
export const update = mutation({
  args: { id: v.id("checklists"), title: v.string() },
  handler: async (ctx, { id, title }) => {
    await ctx.db.patch(id, { title });
  },
});

// DELETE CHECKLIST & ITEMS
export const remove = mutation({
  args: { id: v.id("checklists") },
  handler: async (ctx, { id }) => {
    const items = await ctx.db
      .query("checklistItems")
      .withIndex("by_checklistId_position", (q) => q.eq("checklistId", id))
      .collect();
    for (const item of items) await ctx.db.delete(item._id);
    await ctx.db.delete(id);
  },
});
