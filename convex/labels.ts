import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Get all labels for a card
export const getCardLabels = query({
  args: { cardId: v.id("cards") },
  handler: async (ctx, { cardId }) => {
    const labels = await ctx.db
      .query("cardLabels")
      .withIndex("by_cardId", (q: any) => q.eq("cardId", cardId))
      .collect();
    return labels;
  },
});

// Get all labels in a board
export const getBoardLabels = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const labels = await ctx.db
      .query("cardLabels")
      .withIndex("by_boardId", (q: any) => q.eq("boardId", boardId))
      .collect();
    
    // Group by unique names/colors
    const unique = new Map<string, any>();
    labels.forEach((label: any) => {
      const key = `${label.name}-${label.color}`;
      if (!unique.has(key)) {
        unique.set(key, {
          name: label.name,
          color: label.color,
          count: 0,
        });
      }
      const item = unique.get(key);
      item.count += 1;
    });
    
    return Array.from(unique.values());
  },
});

// Add label to card
export const addLabelToCard = mutation({
  args: {
    cardId: v.id("cards"),
    boardId: v.id("boards"),
    name: v.string(),
    color: v.string(),
  },
  handler: async (ctx, { cardId, boardId, name, color }) => {
    // Check if label already exists for this card
    const existing = await ctx.db
      .query("cardLabels")
      .filter((q) => q.and(
        q.eq(q.field("cardId"), cardId),
        q.eq(q.field("name"), name)
      ))
      .first();

    if (existing) return existing._id;

    const labelId = await ctx.db.insert("cardLabels", {
      cardId,
      boardId,
      name,
      color,
      createdAt: Date.now(),
    });

    return labelId;
  },
});

// Remove label from card
export const removeLabelFromCard = mutation({
  args: { labelId: v.id("cardLabels") },
  handler: async (ctx, { labelId }) => {
    await ctx.db.delete(labelId);
  },
});

// Get cards by label in a board
export const getCardsByLabel = query({
  args: { boardId: v.id("boards"), labelName: v.string() },
  handler: async (ctx, { boardId, labelName }) => {
    const labels = await ctx.db
      .query("cardLabels")
      .filter((q) => q.and(
        q.eq(q.field("boardId"), boardId),
        q.eq(q.field("name"), labelName)
      ))
      .collect();

    const cardIds = labels.map((label: any) => label.cardId);
    
    const cards = await Promise.all(
      cardIds.map((cardId: any) => ctx.db.get(cardId))
    );

    return cards.filter((c) => c !== null);
  },
});
