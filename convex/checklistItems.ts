import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// GET ITEMS BY CHECKLIST
export const getByChecklist = query({
  args: { checklistId: v.id("checklists") },
  handler: async (ctx, { checklistId }) => {
    return await ctx.db
      .query("checklistItems")
      .withIndex("by_checklistId_position", (q) => q.eq("checklistId", checklistId))
      .order("asc")
      .collect();
  },
});

// ADD ITEM
export const addItem = mutation({
  args: { checklistId: v.id("checklists"), text: v.string() },
  handler: async (ctx, { checklistId, text }) => {
    const last = await ctx.db
      .query("checklistItems")
      .withIndex("by_checklistId_position", (q) => q.eq("checklistId", checklistId))
      .order("desc")
      .first();
    const position = last ? last.position + 1 : 0;
    return await ctx.db.insert("checklistItems", {
      checklistId,
      text,
      checked: false,
      position,
      createdAt: Date.now(),
    });
  },
});

// TOGGLE ITEM CHECKED
export const toggle = mutation({
  args: { id: v.id("checklistItems"), checked: v.boolean() },
  handler: async (ctx, { id, checked }) => {
    await ctx.db.patch(id, { checked });
  },
});

// UPDATE ITEM TEXT
export const update = mutation({
  args: { id: v.id("checklistItems"), text: v.string() },
  handler: async (ctx, { id, text }) => {
    await ctx.db.patch(id, { text });
  },
});

// DELETE ITEM
export const remove = mutation({
  args: { id: v.id("checklistItems") },
  handler: async (ctx, { id }) => {
    await ctx.db.delete(id);
  },
});
