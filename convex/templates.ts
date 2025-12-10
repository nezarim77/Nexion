import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Get all public templates
export const getPublicTemplates = query({
  args: {},
  handler: async (ctx) => {
    const templates = await ctx.db
      .query("boardTemplates")
      .withIndex("by_isPublic", (q: any) => q.eq("isPublic", true))
      .collect();
    return templates;
  },
});

// Get user's custom templates
export const getUserTemplates = query({
  args: { createdBy: v.string() },
  handler: async (ctx, { createdBy }) => {
    const templates = await ctx.db
      .query("boardTemplates")
      .withIndex("by_createdBy", (q: any) => q.eq("createdBy", createdBy))
      .collect();
    return templates;
  },
});

// Create board from template
export const createBoardFromTemplate = mutation({
  args: {
    templateId: v.id("boardTemplates"),
    title: v.string(),
    description: v.optional(v.string()),
    color: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, { templateId, title, description, color, imageUrl, userId }) => {
    const template = await ctx.db.get(templateId);
    if (!template) throw new Error("Template tidak ditemukan");

    // Create board
    const boardId = await ctx.db.insert("boards", {
      title,
      description: description || "",
      userId: userId || "",
      color: color || "#3B82F6",
      imageUrl: imageUrl || undefined,
      pinned: false,
      createdAt: Date.now(),
    });

    // Create columns from template
    for (let i = 0; i < (template as any).columns.length; i++) {
      const col = (template as any).columns[i];
      await ctx.db.insert("columns", {
        boardId,
        title: col.title,
        position: i,
        color: col.color || "#f5f5f5",
        createdAt: Date.now(),
      });
    }

    return boardId;
  },
});

// Create custom template from board (save board as template)
export const saveAsTemplate = mutation({
  args: {
    boardId: v.id("boards"),
    name: v.string(),
    description: v.optional(v.string()),
    createdBy: v.string(),
  },
  handler: async (ctx, { boardId, name, description, createdBy }) => {
    // Get board columns
    const columns = await ctx.db
      .query("columns")
      .withIndex("by_boardId", (q: any) => q.eq("boardId", boardId))
      .collect();

    const templateColumns = columns.map((col: any) => ({
      title: col.title,
      color: col.color,
    }));

    const templateId = await ctx.db.insert("boardTemplates", {
      name,
      description: description || "Template buat dari board",
      columns: templateColumns,
      isPublic: false,
      createdBy,
      createdAt: Date.now(),
    });

    return templateId;
  },
});

// Initialize system templates (call once on first setup)
export const initSystemTemplates = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db
      .query("boardTemplates")
      .withIndex("by_isPublic", (q: any) => q.eq("isPublic", true))
      .collect();

    if (existing.length > 0) return; // Already initialized

    const systemTemplates = [
      {
        name: "Kanban Board",
        description: "Template Kanban standar dengan To Do, In Progress, Done",
        icon: "📊",
        columns: [
          { title: "To Do", color: "#fecaca" },
          { title: "In Progress", color: "#fcd34d" },
          { title: "Done", color: "#86efac" },
        ],
      },
      {
        name: "Sprint Planning",
        description: "Template untuk sprint planning agile",
        icon: "⚡",
        columns: [
          { title: "Backlog", color: "#e0e7ff" },
          { title: "Sprint Backlog", color: "#dbeafe" },
          { title: "In Progress", color: "#fed7aa" },
          { title: "Review", color: "#c6f6d5" },
          { title: "Done", color: "#86efac" },
        ],
      },
      {
        name: "To-Do List",
        description: "Simple to-do list template",
        icon: "✅",
        columns: [
          { title: "Task List", color: "#e5e7eb" },
          { title: "Completed", color: "#d1fae5" },
        ],
      },
      {
        name: "Bug Tracking",
        description: "Template untuk tracking dan fixing bugs",
        icon: "🐛",
        columns: [
          { title: "Reported", color: "#fca5a5" },
          { title: "Investigating", color: "#fed7aa" },
          { title: "In Progress", color: "#fcd34d" },
          { title: "Testing", color: "#bfdbfe" },
          { title: "Fixed", color: "#86efac" },
        ],
      },
      {
        name: "Content Calendar",
        description: "Template untuk planning konten",
        icon: "📅",
        columns: [
          { title: "Ideas", color: "#e5e7eb" },
          { title: "Writing", color: "#dbeafe" },
          { title: "Review", color: "#fce7f3" },
          { title: "Publishing", color: "#fcd34d" },
          { title: "Published", color: "#d1fae5" },
        ],
      },
    ];

    for (const template of systemTemplates) {
      await ctx.db.insert("boardTemplates", {
        ...template,
        isPublic: true,
        createdAt: Date.now(),
      });
    }
  },
});
