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

  // Also check boardMembers table
  try {
    const member = await ctx.db
      .query("boardMembers")
      .withIndex("by_boardId_userId", (q: any) => q.eq("boardId", boardId).eq("userId", subject))
      .first();
    if (member) return true;
  } catch (e) {}

  return false;
}

// Extract userId from ctx.auth (token)
async function getUserId(ctx: any): Promise<string | null> {
  try {
    const auth = ctx.auth;
    if (!auth) return null;

    if (typeof auth === "string") {
      return getUserIdFromToken(auth);
    }

    if (typeof auth === "object") {
      // Prefer Convex identity helper when available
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

// =========================
// Get single card
// =========================
export const get = query({
  args: { id: v.id("cards"), userId: v.optional(v.string()) },
  handler: async (ctx, { id, userId: providedUserId }) => {
    const resolvedUserId = await getUserId(ctx);
    if (providedUserId && resolvedUserId && providedUserId !== resolvedUserId) {
      throw new Error("Invalid userId");
    }

    const userId = resolvedUserId ?? providedUserId;
    if (!userId) throw new Error("Not authenticated");

    const card = await ctx.db.get(id);
    if (!card) return null;

    // find board id via column
    const column = await ctx.db.get(card.columnId);
    if (!column) throw new Error("Column not found");

    const allowed = await userHasBoardAccess(ctx, column.boardId, userId);
    if (!allowed) throw new Error("Unauthorized");

    return card;
  },
});

// =========================
// Get all cards in a column
// =========================
export const getByColumn = query({
  args: { columnId: v.id("columns"), userId: v.optional(v.string()) },
  handler: async (ctx, { columnId, userId: providedUserId }) => {
    const resolvedUserId = await getUserId(ctx);
    if (providedUserId && resolvedUserId && providedUserId !== resolvedUserId) {
      throw new Error("Invalid userId");
    }

    const userId = resolvedUserId ?? providedUserId;
    if (!userId) throw new Error("Not authenticated");

    const column = await ctx.db.get(columnId);
    if (!column) throw new Error("Column not found");

    const allowed = await userHasBoardAccess(ctx, column.boardId, userId);
    if (!allowed) throw new Error("Unauthorized");

    return await ctx.db
      .query("cards")
      .withIndex("by_columnId_position", (q) => q.eq("columnId", columnId))
      .order("asc")
      .collect();
  },
});

// =========================
// Create card
// =========================
export const create = mutation({
  args: {
    columnId: v.id("columns"),
    title: v.string(),
    description: v.optional(v.string()),
    position: v.number(),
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

    const column = await ctx.db.get(args.columnId);
    if (!column) throw new Error("Column not found");

    const allowed = await userHasBoardAccess(ctx, column.boardId, userId);
    if (!allowed) throw new Error("Unauthorized");

    return await ctx.db.insert("cards", {
      columnId: args.columnId,
      title: args.title,
      description: args.description ?? "",
      position: args.position,
      color: args.color ?? "#FFFFFF",
      createdAt: Date.now(),
    });
  },
});

// =========================
// Update card
// =========================
export const update = mutation({
  args: {
    id: v.id("cards"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    position: v.optional(v.number()),
    columnId: v.optional(v.id("columns")),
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

    const card = await ctx.db.get(args.id);
    if (!card) throw new Error("Card not found");

    // determine board id: if columnId provided, use that; otherwise get current column
    const columnIdToCheck = args.columnId ?? card.columnId;
    const column = await ctx.db.get(columnIdToCheck);
    if (!column) throw new Error("Column not found");

    const allowed = await userHasBoardAccess(ctx, column.boardId, userId);
    if (!allowed) throw new Error("Unauthorized");

    await ctx.db.patch(args.id, {
      ...(args.title !== undefined ? { title: args.title } : {}),
      ...(args.description !== undefined ? { description: args.description } : {}),
      ...(args.position !== undefined ? { position: args.position } : {}),
      ...(args.columnId !== undefined ? { columnId: args.columnId } : {}),
      ...(args.color !== undefined ? { color: args.color } : {}),
    });
  },
});

// =========================
// Delete card
// =========================
export const remove = mutation({
  args: { id: v.id("cards"), userId: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const resolvedUserId = await getUserId(ctx);
    const providedUserId = args.userId ?? null;

    if (providedUserId && resolvedUserId && providedUserId !== resolvedUserId) {
      throw new Error("Invalid userId");
    }

    const userId = resolvedUserId ?? providedUserId;
    if (!userId) throw new Error("Not authenticated");

    const card = await ctx.db.get(args.id);
    if (!card) throw new Error("Card not found");

    const column = await ctx.db.get(card.columnId);
    if (!column) throw new Error("Column not found");

    const allowed = await userHasBoardAccess(ctx, column.boardId, userId);
    if (!allowed) throw new Error("Unauthorized");

    await ctx.db.delete(args.id);
  },
});

// =========================
// Add attachment to comment
// (still OK — requires board access via comment/card checks elsewhere)
// =========================
export const addAttachmentToCardComment = mutation({
  args: {
    commentId: v.id("comments"),
    fileId: v.id("files"),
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

    const comment = await ctx.db.get(args.commentId);
    if (!comment) throw new Error("Comment not found");

    // find card -> column -> board
    const card = await ctx.db.get(comment.cardId);
    if (!card) throw new Error("Card not found");

    const column = await ctx.db.get(card.columnId);
    if (!column) throw new Error("Column not found");

    const allowed = await userHasBoardAccess(ctx, column.boardId, userId);
    if (!allowed) throw new Error("Unauthorized");

    await ctx.db.patch(args.commentId, {
      attachmentId: args.fileId,
      editedAt: Date.now(),
    });
  },
});
