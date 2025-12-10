import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

const CURSOR_COLORS = [
  "#FF6B6B", "#4ECDC4", "#45B7D1", "#FFA07A", "#98D8C8",
  "#F7DC6F", "#BB8FCE", "#85C1E2", "#F8B88B", "#52C41A",
];

// Get active cursors in a board
export const getActiveCursors = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const now = Date.now();
    const TIMEOUT = 30 * 1000; // 30 seconds inactivity timeout

    const cursors = await ctx.db
      .query("activeCursors")
      .withIndex("by_boardId", (q: any) => q.eq("boardId", boardId))
      .collect();

    // Filter out inactive cursors
    return (cursors as any[]).filter((c) => now - c.lastUpdated < TIMEOUT);
  },
});

// Update user cursor position
export const updateCursorPosition = mutation({
  args: {
    boardId: v.id("boards"),
    userId: v.string(),
    userName: v.optional(v.string()),
    userImage: v.optional(v.string()),
    x: v.number(),
    y: v.number(),
  },
  handler: async (ctx, { boardId, userId, userName, userImage, x, y }) => {
    // Check if cursor already exists
    const existing = await ctx.db
      .query("activeCursors")
      .withIndex("by_boardId_userId", (q: any) => 
        q.eq("boardId", boardId).eq("userId", userId)
      )
      .first();

    if (existing) {
      await ctx.db.patch((existing as any)._id, {
        x,
        y,
        lastUpdated: Date.now(),
      });
      return (existing as any)._id;
    }

    // Create new cursor entry
    const colorIndex = userId.charCodeAt(0) % CURSOR_COLORS.length;
    const cursorId = await ctx.db.insert("activeCursors", {
      boardId,
      userId,
      userName: userName || "User",
      userImage: userImage || "",
      userColor: CURSOR_COLORS[colorIndex],
      x,
      y,
      lastUpdated: Date.now(),
    });

    return cursorId;
  },
});

// Remove cursor when user leaves
export const removeCursor = mutation({
  args: {
    boardId: v.id("boards"),
    userId: v.string(),
  },
  handler: async (ctx, { boardId, userId }) => {
    const cursor = await ctx.db
      .query("activeCursors")
      .withIndex("by_boardId_userId", (q: any) => 
        q.eq("boardId", boardId).eq("userId", userId)
      )
      .first();

    if (cursor) {
      await ctx.db.delete((cursor as any)._id);
    }
  },
});

// Clean up stale cursors (call periodically)
export const cleanupStaleCursors = mutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const TIMEOUT = 2 * 60 * 1000; // 2 minutes

    const allCursors = await ctx.db.query("activeCursors").collect();
    let deleted = 0;

    for (const cursor of allCursors as any[]) {
      if (now - cursor.lastUpdated > TIMEOUT) {
        await ctx.db.delete(cursor._id);
        deleted++;
      }
    }

    return { deleted };
  },
});
