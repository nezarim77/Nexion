import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getUserIdFromToken } from "./utils/auth";

// Helper: check board access (owner or collaborator)
async function userHasBoardAccess(ctx: any, boardId: any, subject: string) {
  const board = await ctx.db.get(boardId);
  if (!board) return false;
  if (board.userId === subject) return true;

  if (Array.isArray(board.collaborators) && board.collaborators.includes(subject)) {
    return true;
  }

  // Check boardMembers table as fallback
  try {
    const member = await ctx.db
      .query("boardMembers")
      .withIndex("by_boardId_userId", (q: any) => q.eq("boardId", boardId).eq("userId", subject))
      .first();
    if (member) return true;
  } catch (e) {}

  return false;
}

// Extract userId from ctx.auth (token) similar to boards.ts
async function getUserId(ctx: any): Promise<string | null> {
  try {
    const auth = ctx.auth;
    if (!auth) return null;

    if (typeof auth === "string") {
      return getUserIdFromToken(auth);
    }

    if (typeof auth === "object") {
      // Try Convex-style identity helper first
      if (typeof auth.getUserIdentity === "function") {
        try {
          const identity = await auth.getUserIdentity();
          if (identity && (identity.subject || identity.userId)) {
            return identity.subject || identity.userId;
          }
        } catch (e) {
          // ignore and fallback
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

async function requireAuth(ctx: any): Promise<string> {
  const userId = await getUserId(ctx);
  if (!userId) throw new Error("Not authenticated");
  return userId;
}

// GET COLUMNS BY BOARD
export const getByBoard = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const userId = await getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const allowed = await userHasBoardAccess(ctx, boardId, userId);
    if (!allowed) throw new Error("Unauthorized");

    return await ctx.db
      .query("columns")
      .withIndex("by_boardId", (q) => q.eq("boardId", boardId))
      .order("asc")
      .collect();
  },
});

// CREATE COLUMN
export const create = mutation({
  args: {
    boardId: v.id("boards"),
    title: v.string(),
    color: v.optional(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const resolvedUserId = await getUserId(ctx);
    const providedUserId = args.userId ?? null;

    if (providedUserId && resolvedUserId && providedUserId !== resolvedUserId) {
      throw new Error("Invalid userId");
    }

    const userId = resolvedUserId ?? providedUserId;
    if (!userId) throw new Error("Not authenticated");

    const allowed = await userHasBoardAccess(ctx, args.boardId, userId);
    if (!allowed) throw new Error("Unauthorized");

    const last = await ctx.db
      .query("columns")
      .withIndex("by_boardId", (q) => q.eq("boardId", args.boardId))
      .order("desc")
      .first();

    const position = last ? last.position + 1 : 0;

    return await ctx.db.insert("columns", {
      boardId: args.boardId,
      title: args.title,
      color: args.color,
      position,
      createdAt: Date.now(),
    });
  },
});

// RENAME COLUMN
export const rename = mutation({
  // Allow updating title, description, and color
  args: {
    id: v.id("columns"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    color: v.optional(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const resolvedUserId = await getUserId(ctx);
    const providedUserId = args.userId ?? null;

    if (providedUserId && resolvedUserId && providedUserId !== resolvedUserId) {
      throw new Error("Invalid userId");
    }

    const userId = resolvedUserId ?? providedUserId;
    if (!userId) throw new Error("Not authenticated");

    const column = await ctx.db.get(args.id);
    if (!column) throw new Error("Column not found");

    const allowed = await userHasBoardAccess(ctx, column.boardId, userId);
    if (!allowed) throw new Error("Unauthorized");

    const patch: any = {};
    if (args.title !== undefined) patch.title = args.title;
    if (args.description !== undefined) patch.description = args.description;
    if (args.color !== undefined) patch.color = args.color;

    if (Object.keys(patch).length > 0) {
      await ctx.db.patch(args.id, patch);
    }
  },
});

// MOVE COLUMN
export const move = mutation({
  args: { id: v.id("columns"), position: v.float64(), userId: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const resolvedUserId = await getUserId(ctx);
    const providedUserId = args.userId ?? null;

    if (providedUserId && resolvedUserId && providedUserId !== resolvedUserId) {
      throw new Error("Invalid userId");
    }

    const userId = resolvedUserId ?? providedUserId;
    if (!userId) throw new Error("Not authenticated");

    const column = await ctx.db.get(args.id);
    if (!column) throw new Error("Column not found");

    const allowed = await userHasBoardAccess(ctx, column.boardId, userId);
    if (!allowed) throw new Error("Unauthorized");

    const boardId = column.boardId;

    // Fetch all columns for the board and reorder them based on new position
    const cols = await ctx.db
      .query("columns")
      .withIndex("by_boardId", (q) => q.eq("boardId", boardId))
      .order("asc")
      .collect();

    // Remove the moving column
    const filtered = cols.filter((c: any) => String(c._id) !== String(args.id));
    // Insert at target position
    filtered.splice(args.position, 0, column);

    // Reassign positions sequentially
    for (let i = 0; i < filtered.length; i++) {
      const c = filtered[i];
      await ctx.db.patch(c._id, { position: i });
    }
  },
});

// DELETE COLUMN + CARDS
export const deleteColumn = mutation({
  args: { columnId: v.id("columns"), userId: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const resolvedUserId = await getUserId(ctx);
    const providedUserId = args.userId ?? null;

    if (providedUserId && resolvedUserId && providedUserId !== resolvedUserId) {
      throw new Error("Invalid userId");
    }

    const userId = resolvedUserId ?? providedUserId;
    if (!userId) throw new Error("Not authenticated");

    const column = await ctx.db.get(args.columnId);
    if (!column) throw new Error("Column not found");

    const allowed = await userHasBoardAccess(ctx, column.boardId, userId);
    if (!allowed) throw new Error("Unauthorized");

    const cards = await ctx.db
      .query("cards")
      .withIndex("by_columnId", (q) => q.eq("columnId", args.columnId))
      .collect();

    for (const card of cards) {
      await ctx.db.delete(card._id);
    }

    await ctx.db.delete(args.columnId);
  },
});
