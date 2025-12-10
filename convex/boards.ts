// convex/boards.ts
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getUserIdFromToken } from "./utils/auth";

// ===========================
// Helper: Get user ID from auth context
// ===========================
async function getUserId(ctx: any): Promise<string | null> {
  // In Convex, ctx.auth contains the auth data set by client.setAuth()
  // We're passing JWT token, so we need to decode it
  try {
    // Check if ctx.auth exists and is the JWT token
    const auth = ctx.auth;

    if (!auth) {
      return null;
    }

    // ctx.auth should be the JWT token string from Clerk
    if (typeof auth === "string") {
      // Decode the JWT token to extract user ID
      const decoded = getUserIdFromToken(auth);
      return decoded;
    }

    // If auth is an object, check if it has the token or userId directly
    if (typeof auth === "object") {
      // Convex server auth object may expose a getUserIdentity() helper
      // (see other modules like documents.ts). Try that first.
      if (typeof auth.getUserIdentity === "function") {
        try {
          const identity = await auth.getUserIdentity();
          // Try multiple likely fields for subject/user id
          const possible = identity && (identity.subject || identity.userId || identity.sub || identity.id);
          if (possible) {
            return possible;
          }
        } catch (e) {
          // Silently fail and try other methods
        }
      }

      if (auth.userId) {
        return auth.userId;
      }
      if (auth.token && typeof auth.token === "string") {
        return getUserIdFromToken(auth.token);
      }
    }

    return null;
  } catch (error) {
    console.error("[boards.ts] Failed to get user ID from token:", error);
    return null;
  }
}

// ===========================
// Helper: Require authentication
// ===========================
async function requireAuth(ctx: any): Promise<string> {
  const userId = await getUserId(ctx);
  
  if (!userId) {
    throw new Error("Not authenticated");
  }
  
  return userId;
}

// ===========================
// Helper: Cek apakah user owner / collaborator
// ===========================
async function userHasBoardAccess(ctx: any, boardId: string, subject: string) {
  const board = await ctx.db.get(boardId);
  if (!board) return false;

  if (board.userId === subject) return true;

  // Check collaborators array on board document
  if (Array.isArray(board.collaborators) && board.collaborators.includes(subject)) {
    return true;
  }

  // Also check boardMembers table (new collaboration model)
  try {
    const member = await ctx.db
      .query("boardMembers")
      .withIndex("by_boardId_userId", (q: any) => q.eq("boardId", boardId).eq("userId", subject))
      .first();
    console.log("[userHasBoardAccess] Checked boardMembers for boardId:", boardId, "userId:", subject, "found:", !!member);
    if (member) return true;
  } catch (e) {
    console.log("[userHasBoardAccess] Error checking boardMembers:", e);
    // ignore and fall through
  }

  return false;
}

// ===========================
// GET ALL BOARDS (owner + collaborator)
// ===========================
export const get = query({
  args: { userId: v.optional(v.string()) },
  handler: async (ctx, { userId: providedUserId }) => {
    const resolvedUserId = await getUserId(ctx);

    // If both provided and resolved exist and mismatch, reject
    if (providedUserId && resolvedUserId && providedUserId !== resolvedUserId) {
      throw new Error("Invalid userId");
    }

    const userId = resolvedUserId ?? providedUserId;

    if (!userId) {
      // If unauthenticated, return empty list
      return [];
    }

    // Get all boards where user is owner or collaborator
    const boards = await ctx.db
      .query("boards")
      .filter((q) => q.eq(q.field("userId"), userId))
      .order("desc")
      .collect();

    return boards;
  },
});

// ===========================
// GET BOARD BY ID
// ===========================
export const getBoard = query({
  args: { id: v.id("boards"), userId: v.optional(v.string()) },
  handler: async (ctx, { id, userId: providedUserId }) => {
    // Resolve server-side identity if available (preferred method)
    const resolvedUserId = await getUserId(ctx);
    console.log("[boards:getBoard] resolvedUserId:", resolvedUserId, "providedUserId:", providedUserId);

    // Prefer resolved identity; only use provided as fallback
    let userId = resolvedUserId;
    if (!userId && providedUserId) {
      userId = providedUserId;
    }

    console.log("[boards:getBoard] effective userId:", userId);

    if (!userId) {
      throw new Error("Not authenticated");
    }

    const board = await ctx.db.get(id);
    console.log("[boards:getBoard] board found:", !!board, "board.userId:", board?.userId);
    if (!board) return null;

    // Check if user is owner or collaborator (considers boardMembers table)
    const allowed = await userHasBoardAccess(ctx, id, userId);
    console.log("[boards:getBoard] userHasBoardAccess result:", allowed, "for userId:", userId);
    if (!allowed) throw new Error("Unauthorized");

    return board;
  },
});

// ===========================
// GET BOARD DETAIL WITH COLUMNS & CARDS
// ===========================
export const getColumnsWithCards = query({
  args: { boardId: v.id("boards"), userId: v.optional(v.string()) },
  handler: async (ctx, { boardId, userId: providedUserId }) => {
    // Resolve server-side identity if available
    const resolvedUserId = await getUserId(ctx);

    // Prefer resolved identity; only use provided as fallback
    let userId = resolvedUserId;
    if (!userId && providedUserId) {
      userId = providedUserId;
    }
    
    if (!userId) throw new Error("Not authenticated");

    const board = await ctx.db.get(boardId);
    if (!board) throw new Error("Board not found");

    // Check access via helper (considers boardMembers table)
    const allowed = await userHasBoardAccess(ctx, boardId, userId);
    if (!allowed) throw new Error("Unauthorized");

    const columns = await ctx.db
      .query("columns")
      .withIndex("by_boardId", (q) => q.eq("boardId", boardId))
      .order("asc")
      .collect();

    return Promise.all(
      columns.map(async (col) => {
        const cards = await ctx.db
          .query("cards")
          .withIndex("by_columnId_position", (q) => q.eq("columnId", col._id))
          .order("asc")
          .collect();

        return {
          ...col,
          cards,
        };
      })
    );
  },
});


// ===========================
// CREATE BOARD (Server-side via Clerk)
// ===========================
export const createBoardServer = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    color: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const providedUserId = args.userId ?? null;
    const resolvedUserId = await getUserId(ctx);

    if (providedUserId && resolvedUserId && providedUserId !== resolvedUserId) {
      throw new Error("Invalid userId");
    }

    const userId = resolvedUserId ?? providedUserId;

    if (!userId) {
      throw new Error("Not authenticated");
    }

    const { userId: _u, ...insertArgs } = args as any;

    return await ctx.db.insert("boards", {
      ...insertArgs,
      userId: userId,
      collaborators: [],
      createdAt: Date.now(),
    });
  },
});

// ===========================
// UPDATE BOARD (Owner + Collaborator)
// ===========================
export const update = mutation({
  args: {
    id: v.id("boards"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    color: v.optional(v.string()),
    collaborators: v.optional(v.array(v.string())),
    pinned: v.optional(v.boolean()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const providedUserId = args.userId ?? null;
    const resolvedUserId = await getUserId(ctx);

    if (providedUserId && resolvedUserId && providedUserId !== resolvedUserId) {
      throw new Error("Invalid userId");
    }

    const userId = resolvedUserId ?? providedUserId;
    if (!userId) throw new Error("Not authenticated");

    const board = await ctx.db.get(args.id);
    if (!board) throw new Error("Board not found");

    const allowed = await userHasBoardAccess(ctx, args.id, userId);
    if (!allowed) throw new Error("Unauthorized");
    const isOwner = board.userId === userId;

    const updateData: any = {};

    if (args.title !== undefined) updateData.title = args.title;
    if (args.description !== undefined) updateData.description = args.description;
    if (args.imageUrl !== undefined) updateData.imageUrl = args.imageUrl;
    if (args.color !== undefined) updateData.color = args.color;

    if (args.pinned !== undefined) updateData.pinned = args.pinned;

    if (args.collaborators !== undefined && isOwner)
      updateData.collaborators = args.collaborators;

    await ctx.db.patch(args.id, updateData);
  },
});

// ===========================
// DELETE BOARD (Owner only)
// ===========================
export const remove = mutation({
  args: { id: v.id("boards"), userId: v.optional(v.string()) },
  handler: async (ctx, { id, userId: providedUserId }) => {
    const resolvedUserId = await getUserId(ctx);

    if (providedUserId && resolvedUserId && providedUserId !== resolvedUserId) {
      throw new Error("Invalid userId");
    }

    const userId = resolvedUserId ?? providedUserId;
    if (!userId) throw new Error("Not authenticated");

    const board = await ctx.db.get(id);
    if (!board) throw new Error("Board not found");

    if (board.userId !== userId)
      throw new Error("Only the owner can delete the board");

    await ctx.db.delete(id);
  },
});

// ===========================
// ADD COLLABORATOR (Owner only)
// ===========================
export const addCollaborator = mutation({
  args: { id: v.id("boards"), collaborator: v.string(), userId: v.optional(v.string()) },
  handler: async (ctx, { id, collaborator, userId: providedUserId }) => {
    const resolvedUserId = await getUserId(ctx);

    if (providedUserId && resolvedUserId && providedUserId !== resolvedUserId) {
      throw new Error("Invalid userId");
    }

    const userId = resolvedUserId ?? providedUserId;
    if (!userId) throw new Error("Not authenticated");

    const board = await ctx.db.get(id);
    if (!board) throw new Error("Board not found");

    if (board.userId !== userId)
      throw new Error("Only owner can invite collaborators");

    const collaborators = board.collaborators ?? [];
    if (!collaborators.includes(collaborator)) collaborators.push(collaborator);

    await ctx.db.patch(id, { collaborators });
  },
});

// ===========================
// TOGGLE PIN (Owner + Collaborator)
// ===========================
export const togglePin = mutation({
  args: { id: v.id("boards"), pinned: v.boolean(), userId: v.optional(v.string()) },
  handler: async (ctx, { id, pinned, userId: providedUserId }) => {
    const resolvedUserId = await getUserId(ctx);

    if (providedUserId && resolvedUserId && providedUserId !== resolvedUserId) {
      throw new Error("Invalid userId");
    }

    const userId = resolvedUserId ?? providedUserId;
    if (!userId) throw new Error("Not authenticated");

    const board = await ctx.db.get(id);
    if (!board) throw new Error("Board not found");

    const allowed = await userHasBoardAccess(ctx, id, userId);
    if (!allowed) throw new Error("Unauthorized");
    const isOwner = board.userId === userId;

    await ctx.db.patch(id, { pinned });
  },
});

// ===========================
// MOVE CARD (Owner + Collaborator)
// ===========================
export const moveCard = mutation({
  args: {
    id: v.id("cards"),
    columnId: v.id("columns"),
    position: v.float64(),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, { id, columnId, position, userId: providedUserId }) => {
    const resolvedUserId = await getUserId(ctx);

    if (providedUserId && resolvedUserId && providedUserId !== resolvedUserId) {
      throw new Error("Invalid userId");
    }

    const userId = resolvedUserId ?? providedUserId;
    if (!userId) throw new Error("Not authenticated");

    const col = await ctx.db.get(columnId);
    if (!col) throw new Error("Column not found");

    const allowed = await userHasBoardAccess(ctx, col.boardId, userId);
    if (!allowed) throw new Error("Unauthorized");

    const card = await ctx.db.get(id);
    if (!card) throw new Error("Card not found");

    const fromColumnId = card.columnId;
    const toColumnId = columnId;

    if (String(fromColumnId) === String(toColumnId)) {
      const cards = await ctx.db
        .query("cards")
        .withIndex("by_columnId_position", (q) => q.eq("columnId", toColumnId))
        .order("asc")
        .collect();

      const filtered = cards.filter((c: any) => String(c._id) !== String(id));
      filtered.splice(position, 0, card);

      for (let i = 0; i < filtered.length; i++) {
        await ctx.db.patch(filtered[i]._id, { position: i });
      }
      return;
    }

    const srcCards = await ctx.db
      .query("cards")
      .withIndex("by_columnId_position", (q) => q.eq("columnId", fromColumnId))
      .order("asc")
      .collect();

    const dstCards = await ctx.db
      .query("cards")
      .withIndex("by_columnId_position", (q) => q.eq("columnId", toColumnId))
      .order("asc")
      .collect();

    const newSrc = srcCards.filter((c: any) => String(c._id) !== String(id));
    const newDst = [...dstCards];
    newDst.splice(position, 0, { ...card, columnId: toColumnId });

    for (let i = 0; i < newSrc.length; i++) {
      await ctx.db.patch(newSrc[i]._id, { position: i });
    }

    for (let i = 0; i < newDst.length; i++) {
      if (String(newDst[i]._id) === String(id)) {
        await ctx.db.patch(id, { columnId: toColumnId, position: i });
      } else {
        await ctx.db.patch(newDst[i]._id, { position: i });
      }
    }
  },
});

// Move board to trash (soft delete)
export const moveToTrash = mutation({
  args: {
    id: v.id("boards"),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, { id, userId }) => {
    const board = await ctx.db.get(id);
    if (!board) throw new Error("Board tidak ditemukan");

    const user = await getUserId(ctx);
    if (!user && !userId) throw new Error("Unauthorized");
    const finalUserId = user || userId;

    if (finalUserId) {
      const allowed = await userHasBoardAccess(ctx, id, finalUserId);
      if (!allowed) throw new Error("Unauthorized");
    }

    await ctx.db.patch(id, {
      isDeleted: true,
      deletedAt: Date.now(),
    });
  },
});

// Restore board from trash
export const restoreFromTrash = mutation({
  args: {
    id: v.id("boards"),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, { id, userId }) => {
    const board = await ctx.db.get(id);
    if (!board) throw new Error("Board tidak ditemukan");

    const user = await getUserId(ctx);
    if (!user && !userId) throw new Error("Unauthorized");
    const finalUserId = user || userId;

    if (finalUserId) {
      const allowed = await userHasBoardAccess(ctx, id, finalUserId);
      if (!allowed) throw new Error("Unauthorized");
    }

    await ctx.db.patch(id, {
      isDeleted: false,
      deletedAt: undefined,
    });
  },
});

// Permanently delete board and all its data
export const permanentlyDeleteBoard = mutation({
  args: {
    id: v.id("boards"),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, { id, userId }) => {
    const board = await ctx.db.get(id);
    if (!board) throw new Error("Board tidak ditemukan");

    const user = await getUserId(ctx);
    if (!user && !userId) throw new Error("Unauthorized");
    const finalUserId = user || userId;

    if (finalUserId) {
      const allowed = await userHasBoardAccess(ctx, id, finalUserId);
      if (!allowed) throw new Error("Unauthorized");
    }

    // Get all columns for this board
    const columns = await ctx.db
      .query("columns")
      .withIndex("by_boardId", (q) => q.eq("boardId", id))
      .collect();

    // Delete all cards and related data for each column
    for (const col of columns) {
      const cards = await ctx.db
        .query("cards")
        .withIndex("by_columnId", (q) => q.eq("columnId", col._id))
        .collect();

      for (const card of cards) {
        // Delete checklists and checklist items
        const checklists = await ctx.db
          .query("checklists")
          .withIndex("by_cardId", (q) => q.eq("cardId", card._id))
          .collect();

        for (const checklist of checklists) {
          const items = await ctx.db
            .query("checklistItems")
            .withIndex("by_checklistId_position", (q) => q.eq("checklistId", checklist._id))
            .collect();

          for (const item of items) {
            await ctx.db.delete(item._id);
          }
          await ctx.db.delete(checklist._id);
        }

        // Delete comments
        const comments = await ctx.db
          .query("comments")
          .withIndex("by_card", (q) => q.eq("cardId", card._id))
          .collect();

        for (const comment of comments) {
          await ctx.db.delete(comment._id);
        }

        // Delete card
        await ctx.db.delete(card._id);
      }

      // Delete column
      await ctx.db.delete(col._id);
    }

    // Delete board
    await ctx.db.delete(id);
  },
});

// Get deleted boards for user
export const getDeletedBoards = query({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, { userId }) => {
    const allBoards = await ctx.db
      .query("boards")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const deleted = allBoards.filter((b: any) => b.isDeleted === true);
    return deleted.sort((a: any, b: any) => (b.deletedAt || 0) - (a.deletedAt || 0));
  },
});
