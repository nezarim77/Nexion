import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Update board settings
export const updateBoardSettings = mutation({
  args: {
    id: v.id("boards"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    color: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    pinned: v.optional(v.boolean()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, { id, title, description, color, imageUrl, pinned, userId }) => {
    const board = await ctx.db.get(id);
    if (!board) throw new Error("Board tidak ditemukan");

    // Check ownership
    if (userId && (board as any).userId !== userId) {
      throw new Error("Hanya pemilik board yang bisa mengubah settings");
    }

    const updates: any = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (color !== undefined) updates.color = color;
    if (imageUrl !== undefined) updates.imageUrl = imageUrl;
    if (pinned !== undefined) updates.pinned = pinned;

    await ctx.db.patch(id, updates);
    return await ctx.db.get(id);
  },
});

// Archive board (soft delete)
export const archiveBoard = mutation({
  args: {
    id: v.id("boards"),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, { id, userId }) => {
    const board = await ctx.db.get(id);
    if (!board) throw new Error("Board tidak ditemukan");

    // Check ownership
    if (userId && (board as any).userId !== userId) {
      throw new Error("Hanya pemilik board yang bisa mengarchive");
    }

    // Mark as archived (add archived flag)
    await ctx.db.patch(id, {
      archived: true,
      archivedAt: Date.now(),
    } as any);
  },
});

// Restore archived board
export const restoreBoard = mutation({
  args: { id: v.id("boards"), userId: v.optional(v.string()) },
  handler: async (ctx, { id, userId }) => {
    const board = await ctx.db.get(id);
    if (!board) throw new Error("Board tidak ditemukan");

    if (userId && (board as any).userId !== userId) {
      throw new Error("Hanya pemilik board yang bisa restore");
    }

    await ctx.db.patch(id, {
      archived: false,
      archivedAt: undefined,
    } as any);
  },
});

// Get board settings
export const getBoardSettings = query({
  args: { id: v.id("boards") },
  handler: async (ctx, { id }) => {
    const board = await ctx.db.get(id);
    if (!board) return null;

    const columns = await ctx.db
      .query("columns")
      .withIndex("by_boardId", (q: any) => q.eq("boardId", id))
      .collect();

    const members = await ctx.db
      .query("boardMembers")
      .withIndex("by_boardId", (q: any) => q.eq("boardId", id))
      .collect();

    let totalCards = 0;
    for (const col of columns) {
      const cards = await ctx.db
        .query("cards")
        .withIndex("by_columnId", (q: any) => q.eq("columnId", col._id))
        .collect();
      totalCards += cards.length;
    }

    return {
      ...board,
      stats: {
        totalColumns: columns.length,
        totalCards,
        totalMembers: members.length,
      },
    };
  },
});

// Export board data (JSON)
export const exportBoardAsJSON = query({
  args: { id: v.id("boards") },
  handler: async (ctx, { id }) => {
    const board = await ctx.db.get(id);
    if (!board) throw new Error("Board tidak ditemukan");

    const columns = await ctx.db
      .query("columns")
      .withIndex("by_boardId", (q: any) => q.eq("boardId", id))
      .collect();

    const columnData = await Promise.all(
      columns.map(async (col: any) => {
        const cards = await ctx.db
          .query("cards")
          .withIndex("by_columnId", (q: any) => q.eq("columnId", col._id))
          .collect();

        const cardData = await Promise.all(
          cards.map(async (card: any) => {
            const labels = await ctx.db
              .query("cardLabels")
              .withIndex("by_cardId", (q: any) => q.eq("cardId", card._id))
              .collect();

            const dueDate = await ctx.db
              .query("cardDueDates")
              .withIndex("by_cardId", (q: any) => q.eq("cardId", card._id))
              .first();

            const attachments = await ctx.db
              .query("cardAttachments")
              .withIndex("by_cardId", (q: any) => q.eq("cardId", card._id))
              .collect();

            return {
              ...card,
              labels,
              dueDate,
              attachments,
            };
          })
        );

        return {
          ...col,
          cards: cardData,
        };
      })
    );

    const members = await ctx.db
      .query("boardMembers")
      .withIndex("by_boardId", (q: any) => q.eq("boardId", id))
      .collect();

    return {
      board: {
        ...board,
        columns: columnData,
        members,
      },
      exportedAt: new Date().toISOString(),
      version: "1.0",
    };
  },
});

// Duplicate board
export const duplicateBoard = mutation({
  args: {
    boardId: v.id("boards"),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, { boardId, userId }) => {
    const originalBoard = await ctx.db.get(boardId);
    if (!originalBoard) throw new Error("Board tidak ditemukan");

    const original = originalBoard as any;

    // Create new board
    const newBoardId = await ctx.db.insert("boards", {
      title: `${original.title} (Copy)`,
      description: original.description,
      color: original.color,
      imageUrl: original.imageUrl,
      userId: userId || original.userId,
      collaborators: [],
      pinned: false,
      createdAt: Date.now(),
    });

    // Duplicate columns and cards
    const columns = await ctx.db
      .query("columns")
      .withIndex("by_boardId", (q: any) => q.eq("boardId", boardId))
      .collect();

    for (const col of columns) {
      const newColId = await ctx.db.insert("columns", {
        boardId: newBoardId,
        title: (col as any).title,
        description: (col as any).description,
        position: (col as any).position,
        color: (col as any).color,
        createdAt: Date.now(),
      });

      const cards = await ctx.db
        .query("cards")
        .withIndex("by_columnId", (q: any) => q.eq("columnId", col._id))
        .collect();

      for (const card of cards) {
        await ctx.db.insert("cards", {
          columnId: newColId,
          title: (card as any).title,
          description: (card as any).description,
          position: (card as any).position,
          color: (card as any).color,
          createdAt: Date.now(),
        });
      }
    }

    return newBoardId;
  },
});
