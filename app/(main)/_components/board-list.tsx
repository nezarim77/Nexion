"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@clerk/nextjs";
import { useAuthUser } from "@/hooks/useAuthUser";
import { useBoardCache } from "@/app/providers/BoardCacheProvider";

interface BoardListProps {
  onSelectBoard: (boardId: string) => void;
}

export const BoardList = ({ onSelectBoard }: BoardListProps) => {
  const { isLoaded, isSignedIn } = useAuth();
  const { userId } = useAuthUser();
  const { getMergedBoards, optimisticBoards } = useBoardCache();

  const serverBoards =
    useQuery(
      api.boards.get,
      !isLoaded || !isSignedIn ? "skip" : { userId }
    ) || [];

  const boards = getMergedBoards(serverBoards);

  console.log("[board-list] userId:", userId, "boards.length:", boards.length, "optimistic:", optimisticBoards.length);

  if (!boards.length)
    return (
      <p className="p-2 text-sm text-muted-foreground">
        Belum ada board
      </p>
    );

  return (
    <div className="flex flex-col">
      {boards.map((board: any) => (
        <button
          key={board._id}
          onClick={() => onSelectBoard(board._id)}
          className="text-left px-2 py-1 rounded hover:bg-gray-200"
        >
          {board.title}
        </button>
      ))}
    </div>
  );
};
