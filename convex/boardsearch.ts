import { query } from "./_generated/server";
import { v } from "convex/values";

// Search boards by title or description
export const searchBoards = query({
  args: { 
    query: v.string(),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, { query: searchQuery, userId }) => {
    // Get all boards first (limited query)
    let boards = await ctx.db.query("boards").collect();

    // Filter by userId if provided
    if (userId) {
      boards = boards.filter((b: any) => {
        return b.userId === userId || (b.collaborators || []).includes(userId);
      });
    }

    // Filter by search query (case-insensitive)
    const lowerQuery = searchQuery.toLowerCase();
    boards = boards.filter((b: any) => {
      const titleMatch = b.title.toLowerCase().includes(lowerQuery);
      const descMatch = (b.description || "").toLowerCase().includes(lowerQuery);
      return titleMatch || descMatch;
    });

    return boards;
  },
});

// Get boards by owner
export const getBoardsByOwner = query({
  args: { ownerClerkId: v.string() },
  handler: async (ctx, { ownerClerkId }) => {
    const boards = await ctx.db
      .query("boards")
      .withIndex("by_user", (q: any) => q.eq("userId", ownerClerkId))
      .collect();
    return boards;
  },
});

// Get boards where user is collaborator
export const getBoardsAsCollaborator = query({
  args: { userClerkId: v.string() },
  handler: async (ctx, { userClerkId }) => {
    // Query from boardMembers table
    const memberships = await ctx.db
      .query("boardMembers")
      .withIndex("by_userId", (q: any) => q.eq("userId", userClerkId))
      .collect();

    const boardIds = memberships.map((m: any) => m.boardId);
    const boards = await Promise.all(
      boardIds.map((id) => ctx.db.get(id))
    );

    return boards.filter((b) => b !== null);
  },
});

// Advanced board search with filters
export const advancedSearchBoards = query({
  args: {
    query: v.optional(v.string()),
    userId: v.optional(v.string()),
    sortBy: v.optional(v.string()), // "recent", "oldest", "name"
    includeCollaborated: v.optional(v.boolean()),
  },
  handler: async (ctx, { query: searchQuery, userId, sortBy = "recent", includeCollaborated = true }) => {
    let boards: any[] = [];

    // Get owned boards
    if (userId) {
      const owned = await ctx.db
        .query("boards")
        .withIndex("by_user", (q: any) => q.eq("userId", userId))
        .collect();
      boards = [...owned];

      // Get collaborated boards
      if (includeCollaborated) {
        const memberships = await ctx.db
          .query("boardMembers")
          .withIndex("by_userId", (q: any) => q.eq("userId", userId))
          .collect();

        const collaborated = await Promise.all(
          memberships.map((m: any) => ctx.db.get(m.boardId))
        );

        boards = [...boards, ...collaborated.filter((b) => b !== null)];
      }
    } else {
      boards = await ctx.db.query("boards").collect();
    }

    // Remove duplicates
    const uniqueBoards = new Map<string, any>();
    boards.forEach((b: any) => {
      if (!uniqueBoards.has(String(b._id))) {
        uniqueBoards.set(String(b._id), b);
      }
    });
    boards = Array.from(uniqueBoards.values());

    // Filter by search query
    if (searchQuery) {
      const lowerQuery = searchQuery.toLowerCase();
      boards = boards.filter((b: any) => {
        const titleMatch = b.title.toLowerCase().includes(lowerQuery);
        const descMatch = (b.description || "").toLowerCase().includes(lowerQuery);
        return titleMatch || descMatch;
      });
    }

    // Sort
    if (sortBy === "name") {
      boards.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === "oldest") {
      boards.sort((a, b) => a.createdAt - b.createdAt);
    } else {
      // recent (default)
      boards.sort((a, b) => b.createdAt - a.createdAt);
    }

    return boards;
  },
});

// Get board statistics
export const getBoardStats = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const board = await ctx.db.get(boardId);
    if (!board) return null;

    const columns = await ctx.db
      .query("columns")
      .withIndex("by_boardId", (q: any) => q.eq("boardId", boardId))
      .collect();

    let totalCards = 0;
    const columnStats = await Promise.all(
      columns.map(async (col: any) => {
        const cards = await ctx.db
          .query("cards")
          .withIndex("by_columnId", (q: any) => q.eq("columnId", col._id))
          .collect();
        totalCards += cards.length;
        return {
          columnId: col._id,
          title: col.title,
          cardCount: cards.length,
        };
      })
    );

    const collaborators = await ctx.db
      .query("boardMembers")
      .withIndex("by_boardId", (q: any) => q.eq("boardId", boardId))
      .collect();

    const activities = await ctx.db
      .query("boardActivities")
      .withIndex("by_boardId", (q: any) => q.eq("boardId", boardId))
      .collect();

    return {
      boardId,
      title: (board as any).title,
      totalColumns: columns.length,
      totalCards,
      totalCollaborators: collaborators.length,
      recentActivities: activities.length,
      columnStats,
    };
  },
});
