import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";

// Helper: Get user ID from Clerk identity via Convex auth
async function getUserId(ctx: any): Promise<string | null> {
  try {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    return identity.subject || null;
  } catch (error) {
    return null;
  }
}

// =====================
// INVITE USER TO BOARD
// =====================
export const inviteUserToBoard = mutation({
  args: {
    boardId: v.id("boards"),
    toEmail: v.string(),
  },
  handler: async (ctx, { boardId, toEmail }) => {
    const userId = await getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Verify user is board owner
    const board = await ctx.db.get(boardId);
    if (!board) throw new Error("Board not found");
    if (board.userId !== userId) throw new Error("Only board owner can invite");

    // Normalize email
    const normalizedEmail = toEmail.toLowerCase().trim();

    // Check if already invited or is member
    const existing = await ctx.db
      .query("boardInvitations")
      .withIndex("by_boardId_email", (q) =>
        q.eq("boardId", boardId).eq("toEmail", normalizedEmail)
      )
      .first();

    if (existing && existing.status === "pending") {
      throw new Error("Invitation already sent");
    }

    // Check if already a member
    const member = await ctx.db
      .query("boardMembers")
      .withIndex("by_boardId_userId", (q) =>
        q.eq("boardId", boardId).eq("userId", normalizedEmail)
      )
      .first();

    if (member) {
      throw new Error("User is already a member");
    }

    // Resolve inviter email if available
    let inviterEmail = "unknown";
    try {
      const auth = ctx.auth;
      if (auth && typeof auth === "object" && typeof auth.getUserIdentity === "function") {
        const identity = await auth.getUserIdentity();
        inviterEmail = identity?.email || inviterEmail;
      }
    } catch (e) {
      // ignore
    }

    // Create invitation
    const invitationId = await ctx.db.insert("boardInvitations", {
      boardId,
      fromUserId: userId,
      fromUserEmail: inviterEmail,
      toEmail: normalizedEmail,
      status: "pending",
      invitedAt: Date.now(),
    });

    return invitationId;
  },
});

// =====================
// GET PENDING INVITATIONS
// =====================
export const getPendingInvitations = query({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const normalizedEmail = email.toLowerCase().trim();

    const invitations = await ctx.db
      .query("boardInvitations")
      .withIndex("by_email", (q) => q.eq("toEmail", normalizedEmail))
      .collect();

    const pendingInvitations = invitations.filter(
      (inv) => inv.status === "pending"
    );

    // Enrich with board data
    return Promise.all(
      pendingInvitations.map(async (inv) => {
        const board = await ctx.db.get(inv.boardId);
        return {
          _id: inv._id,
          boardId: inv.boardId,
          boardTitle: board?.title || "Unknown Board",
          fromUserEmail: inv.fromUserEmail,
          invitedAt: inv.invitedAt,
        };
      })
    );
  },
});

// =====================
// ACCEPT INVITATION
// =====================
export const acceptInvitation = mutation({
  args: {
    invitationId: v.id("boardInvitations"),
    userId: v.string(),
    userEmail: v.string(),
  },
  handler: async (ctx, { invitationId, userId, userEmail }) => {
    const invitation = await ctx.db.get(invitationId);
    if (!invitation) throw new Error("Invitation not found");

    if (invitation.status !== "pending") {
      throw new Error("Invitation is no longer valid");
    }

    const normalizedEmail = userEmail.toLowerCase().trim();
    if (invitation.toEmail !== normalizedEmail) {
      throw new Error("Email mismatch");
    }

    // Update invitation status
    await ctx.db.patch(invitationId, {
      status: "accepted",
      acceptedAt: Date.now(),
    });

    // Add to board members
    await ctx.db.insert("boardMembers", {
      boardId: invitation.boardId,
      userId,
      userEmail: normalizedEmail,
      role: "collaborator",
      joinedAt: Date.now(),
    });

    return invitationId;
  },
});

// =====================
// REJECT INVITATION
// =====================
export const rejectInvitation = mutation({
  args: { invitationId: v.id("boardInvitations") },
  handler: async (ctx, { invitationId }) => {
    const invitation = await ctx.db.get(invitationId);
    if (!invitation) throw new Error("Invitation not found");

    await ctx.db.patch(invitationId, { status: "rejected" });
    return invitationId;
  },
});

// =====================
// GET BOARD COLLABORATORS
// =====================
export const getBoardCollaborators = query({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const members = await ctx.db
      .query("boardMembers")
      .withIndex("by_boardId", (q) => q.eq("boardId", boardId))
      .collect();

    return members;
  },
});

// =====================
// REMOVE COLLABORATOR
// =====================
export const removeCollaborator = mutation({
  args: {
    boardId: v.id("boards"),
    memberId: v.id("boardMembers"),
  },
  handler: async (ctx, { boardId, memberId }) => {
    const userId = await getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Verify user is board owner
    const board = await ctx.db.get(boardId);
    if (!board) throw new Error("Board not found");
    if (board.userId !== userId) throw new Error("Only owner can remove members");

    const member = await ctx.db.get(memberId);
    if (!member) throw new Error("Member not found");
    if (member.boardId !== boardId) throw new Error("Member not in this board");

    // Can't remove owner
    if (member.role === "owner") {
      throw new Error("Cannot remove board owner");
    }

    await ctx.db.delete(memberId);
    return memberId;
  },
});

// =====================
// LEAVE BOARD
// =====================
export const leaveBoard = mutation({
  args: { boardId: v.id("boards") },
  handler: async (ctx, { boardId }) => {
    const userId = await getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const member = await ctx.db
      .query("boardMembers")
      .withIndex("by_boardId_userId", (q) =>
        q.eq("boardId", boardId).eq("userId", userId)
      )
      .first();

    if (!member) throw new Error("Not a member of this board");

    // Can't leave if owner
    if (member.role === "owner") {
      throw new Error("Owner cannot leave their own board");
    }

    await ctx.db.delete(member._id);
    return member._id;
  },
});

// =====================
// CHECK IF USER CAN ACCESS BOARD
// =====================
export const canAccessBoard = query({
  args: { boardId: v.id("boards"), userId: v.string() },
  handler: async (ctx, { boardId, userId }) => {
    const board = await ctx.db.get(boardId);
    if (!board) return false;

    // Owner can access
    if (board.userId === userId) return true;

    // Check if collaborator
    const member = await ctx.db
      .query("boardMembers")
      .withIndex("by_boardId_userId", (q) =>
        q.eq("boardId", boardId).eq("userId", userId)
      )
      .first();

    return !!member;
  },
});

// =====================
// GET USER'S BOARDS (OWNED + COLLABORATED)
// =====================
export const getUserBoards = query({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) => {
    // Get owned boards
    const ownedBoards = await ctx.db
      .query("boards")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    // Get collaborated boards
    const membershipRecords = await ctx.db
      .query("boardMembers")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .collect();

    const collaboratedBoards = await Promise.all(
      membershipRecords.map((m) => ctx.db.get(m.boardId))
    );

    // Combine and deduplicate
    const allBoards = [
      ...ownedBoards,
      ...collaboratedBoards.filter((b) => b),
    ];

    const uniqueBoards = Array.from(
      new Map(allBoards.map((b) => [b?._id, b])).values()
    ).filter(Boolean);

    return uniqueBoards;
  },
});
