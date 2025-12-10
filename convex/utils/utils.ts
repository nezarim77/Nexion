import type { Id } from "../_generated/dataModel";

export function toBoardId(id: string): Id<"boards"> {
  return id as Id<"boards">;
}

export function toColumnId(id: string): Id<"columns"> {
  return id as Id<"columns">;
}

export function toCardId(id: string): Id<"cards"> {
  return id as Id<"cards">;
}
