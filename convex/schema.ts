import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  boards: defineTable({
    title: v.string(),
    // owner
    userId: v.optional(v.string()),
    // collaborators: array of user ids (strings)
    collaborators: v.optional(v.array(v.string())),
    description: v.optional(v.string()),
    color: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    pinned: v.optional(v.boolean()),
    archived: v.optional(v.boolean()),
    archivedAt: v.optional(v.number()),
    isDeleted: v.optional(v.boolean()),
    deletedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_createdAt", ["createdAt"])
    .index("by_isDeleted", ["isDeleted"]),

  columns: defineTable({
    boardId: v.id("boards"),
    title: v.string(),
    description: v.optional(v.string()),
    position: v.number(),
    color: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_boardId", ["boardId"])
    .index("by_boardId_position", ["boardId", "position"]),

  cards: defineTable({
    columnId: v.id("columns"),
    title: v.string(),
    description: v.optional(v.string()),
    position: v.number(),
    color: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_columnId", ["columnId"])
    .index("by_columnId_position", ["columnId", "position"]),

  checklists: defineTable({
    cardId: v.id("cards"),
    title: v.string(),
    createdAt: v.number(),
  }).index("by_cardId", ["cardId"]),

  checklistItems: defineTable({
    checklistId: v.id("checklists"),
    text: v.string(),
    checked: v.boolean(),
    position: v.number(),
    createdAt: v.number(),
  }).index("by_checklistId_position", ["checklistId", "position"]),

  comments: defineTable({
    cardId: v.id("cards"),
    userId: v.optional(v.string()),
    userName: v.optional(v.string()),
    userImage: v.optional(v.string()),
    text: v.string(),
    attachmentId: v.optional(v.string()),
    gifUrl: v.optional(v.string()),
    editedAt: v.optional(v.number()),
    createdAt: v.number(),
  }).index("by_card", ["cardId"]),

  files: defineTable({
    name: v.string(),
    type: v.string(),
    storageId: v.string(),
    cardId: v.optional(v.id("cards")),
    createdAt: v.number(),
  }),

  boardInvitations: defineTable({
    boardId: v.id("boards"),
    fromUserId: v.string(),
    fromUserEmail: v.optional(v.string()),
    toEmail: v.string(),
    status: v.string(), // "pending", "accepted", "rejected"
    invitedAt: v.number(),
    acceptedAt: v.optional(v.number()),
  })
    .index("by_email", ["toEmail"])
    .index("by_boardId_email", ["boardId", "toEmail"])
    .index("by_status", ["status"]),

  boardMembers: defineTable({
    boardId: v.id("boards"),
    userId: v.string(),
    userEmail: v.string(),
    role: v.string(), // "owner", "collaborator"
    joinedAt: v.number(),
  })
    .index("by_boardId", ["boardId"])
    .index("by_userId", ["userId"])
    .index("by_boardId_userId", ["boardId", "userId"]),
  
  users: defineTable({
    clerkId: v.string(),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clerkId", ["clerkId"]),

  // Board Templates (Feature 1)
  boardTemplates: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    icon: v.optional(v.string()),
    columns: v.array(v.object({
      title: v.string(),
      color: v.optional(v.string()),
    })),
    isPublic: v.boolean(), // true = template sistem, false = user-created
    createdBy: v.optional(v.string()), // clerkId
    createdAt: v.number(),
  })
    .index("by_isPublic", ["isPublic"])
    .index("by_createdBy", ["createdBy"]),

  // Card Labels (Feature 3)
  cardLabels: defineTable({
    cardId: v.id("cards"),
    boardId: v.id("boards"),
    name: v.string(),
    color: v.string(), // hex color
    createdAt: v.number(),
  })
    .index("by_cardId", ["cardId"])
    .index("by_boardId", ["boardId"]),

  // Card Due Dates & Reminders (Feature 4)
  cardDueDates: defineTable({
    cardId: v.id("cards"),
    boardId: v.id("boards"),
    dueDate: v.number(), // timestamp
    reminders: v.optional(v.array(v.object({
      type: v.string(), // "at_time", "1_day_before", "1_hour_before"
      sent: v.boolean(),
    }))),
    completed: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_cardId", ["cardId"])
    .index("by_boardId_dueDate", ["boardId", "dueDate"]),

  // Card Attachments (Feature 5)
  cardAttachments: defineTable({
    cardId: v.id("cards"),
    boardId: v.id("boards"),
    fileName: v.string(),
    fileSize: v.number(),
    fileType: v.string(),
    storageId: v.string(), // EdgeStore storageId
    uploadedBy: v.optional(v.string()), // clerkId
    uploadedAt: v.number(),
  })
    .index("by_cardId", ["cardId"])
    .index("by_boardId", ["boardId"]),

  // Board Activity Log (for tracking & audit)
  boardActivities: defineTable({
    boardId: v.id("boards"),
    userId: v.optional(v.string()), // clerkId
    action: v.string(), // "create_card", "move_card", "delete_card", "edit_card", etc
    targetType: v.string(), // "card", "column", "board"
    targetId: v.optional(v.string()), // card/column id
    targetTitle: v.optional(v.string()),
    details: v.optional(v.object({})), // flexible object for action details
    createdAt: v.number(),
  })
    .index("by_boardId", ["boardId"])
    .index("by_boardId_createdAt", ["boardId", "createdAt"]),

  // Active User Cursors (Feature 10)
  activeCursors: defineTable({
    boardId: v.id("boards"),
    userId: v.string(), // clerkId
    userName: v.optional(v.string()),
    userImage: v.optional(v.string()),
    userColor: v.string(), // assigned color for cursor
    x: v.number(),
    y: v.number(),
    lastUpdated: v.number(),
  })
    .index("by_boardId", ["boardId"])
    .index("by_boardId_userId", ["boardId", "userId"]),
});
