// convex/files.ts
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Generate upload URL for Convex storage
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

// Save file metadata
export const save = mutation({
  args: {
    fileId: v.string(),
    name: v.string(),
    type: v.string(),
    cardId: v.optional(v.id("cards")),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("files", {
      storageId: args.fileId, // map fileId ke storageId
      name: args.name,
      type: args.type,
      cardId: args.cardId ?? undefined,
      createdAt: Date.now(),
    });
  },
});

// Get file URL from storage
export const getFileUrl = query({
  args: { attachmentId: v.string() },
  handler: async (ctx, args) => {
    try {
      console.log("[files.getFileUrl] Fetching URL for attachmentId:", args.attachmentId);
      const url = await ctx.storage.getUrl(args.attachmentId);
      console.log("[files.getFileUrl] Successfully got URL:", { attachmentId: args.attachmentId, urlExists: !!url });
      return url;
    } catch (err) {
      console.error("[files.getFileUrl] Failed to get URL for:", args.attachmentId, err);
      return null;
    }
  },
});