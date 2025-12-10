"use client";

import React, { createContext, useContext, useState } from "react";

type Board = any;

type BoardCacheContextType = {
  optimisticBoards: Board[];
  addBoard: (b: Board) => void;
  clearOptimistic: (id?: string) => void;
  getMergedBoards: (serverBoards: Board[]) => Board[];
};

const BoardCacheContext = createContext<BoardCacheContextType | null>(null);

export function BoardCacheProvider({ children }: { children: React.ReactNode }) {
  const [optimisticBoards, setOptimisticBoards] = useState<Board[]>([]);

  const addBoard = (b: Board) => {
    setOptimisticBoards((prev) => {
      // avoid duplicates
      if (prev.find((x) => String(x._id) === String(b._id))) return prev;
      return [b, ...prev];
    });
  };

  const clearOptimistic = (id?: string) => {
    setOptimisticBoards((prev) => {
      if (!id) return [];
      return prev.filter((b) => String(b._id) !== String(id));
    });
  };

  const getMergedBoards = (serverBoards: Board[]) => {
    const ids = new Set(serverBoards.map((b) => String(b._id)));
    // Keep optimistic boards that server doesn't know yet, prepend them
    return [...optimisticBoards.filter((b) => !ids.has(String(b._id))), ...serverBoards];
  };

  return (
    <BoardCacheContext.Provider value={{ optimisticBoards, addBoard, clearOptimistic, getMergedBoards }}>
      {children}
    </BoardCacheContext.Provider>
  );
}

export function useBoardCache() {
  const ctx = useContext(BoardCacheContext);
  if (!ctx) throw new Error("useBoardCache must be used within BoardCacheProvider");
  return ctx;
}
