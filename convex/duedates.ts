import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Get due date for a card
export const getCardDueDate = query({
  args: { cardId: v.id("cards") },
  handler: async (ctx, { cardId }) => {
    const dueDate = await ctx.db
      .query("cardDueDates")
      .withIndex("by_cardId", (q: any) => q.eq("cardId", cardId))
      .first();
    return dueDate || null;
  },
});

// Get all cards with due dates in a board
export const getBoardCardsDueDate = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const dueDates = await ctx.db
      .query("cardDueDates")
      .withIndex("by_boardId_dueDate", (q: any) => q.eq("boardId", boardId))
      .collect();
    return dueDates;
  },
});

// Get overdue cards
export const getOverdueCards = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const now = Date.now();
    const dueDates = await ctx.db
      .query("cardDueDates")
      .withIndex("by_boardId_dueDate", (q: any) => q.eq("boardId", boardId))
      .filter((q) => q.and(
        q.lt(q.field("dueDate"), now),
        q.eq(q.field("completed"), false)
      ))
      .collect();
    return dueDates;
  },
});

// Set due date for a card
export const setCardDueDate = mutation({
  args: {
    cardId: v.id("cards"),
    boardId: v.id("boards"),
    dueDate: v.number(),
    reminders: v.optional(v.array(v.object({
      type: v.string(),
      sent: v.boolean(),
    }))),
  },
  handler: async (ctx, { cardId, boardId, dueDate, reminders }) => {
    // Check if due date already exists
    const existing = await ctx.db
      .query("cardDueDates")
      .withIndex("by_cardId", (q: any) => q.eq("cardId", cardId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        dueDate,
        reminders: reminders || existing.reminders,
      });
      return existing._id;
    }

    const dueDateId = await ctx.db.insert("cardDueDates", {
      cardId,
      boardId,
      dueDate,
      reminders: reminders || [
        { type: "at_time", sent: false },
        { type: "1_day_before", sent: false },
      ],
      completed: false,
      createdAt: Date.now(),
    });

    return dueDateId;
  },
});

// Mark due date as completed
export const completeDueDate = mutation({
  args: { dueDateId: v.id("cardDueDates") },
  handler: async (ctx, { dueDateId }) => {
    await ctx.db.patch(dueDateId, {
      completed: true,
    });
  },
});

// Remove due date from card
export const removeDueDate = mutation({
  args: { dueDateId: v.id("cardDueDates") },
  handler: async (ctx, { dueDateId }) => {
    await ctx.db.delete(dueDateId);
  },
});

// Mark reminder as sent
export const markReminderSent = mutation({
  args: { dueDateId: v.id("cardDueDates"), reminderType: v.string() },
  handler: async (ctx, { dueDateId, reminderType }) => {
    const dueDate = await ctx.db.get(dueDateId);
    if (!dueDate) throw new Error("Due date not found");

    const reminders = ((dueDate as any).reminders || []).map((r: any) => ({
      type: r.type,
      sent: r.type === reminderType ? true : r.sent,
    }));

    await ctx.db.patch(dueDateId, { reminders });
  },
});

// Get upcoming due dates (next 7 days)
export const getUpcomingDueDates = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const now = Date.now();
    const sevenDaysLater = now + 7 * 24 * 60 * 60 * 1000;

    const dueDates = await ctx.db
      .query("cardDueDates")
      .withIndex("by_boardId_dueDate", (q: any) => q.eq("boardId", boardId))
      .filter((q) => q.and(
        q.gte(q.field("dueDate"), now),
        q.lte(q.field("dueDate"), sevenDaysLater),
        q.eq(q.field("completed"), false)
      ))
      .collect();

    return dueDates;
  },
});
