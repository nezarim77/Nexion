"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useAuthUser } from "@/hooks/useAuthUser";

interface ActiveCursorDisplayProps {
  boardId: Id<"boards">;
  currentUserColor?: string;
}

interface Cursor {
  _id: string;
  userId: string;
  userName: string;
  userImage: string;
  userColor: string;
  x: number;
  y: number;
}

export function ActiveCursorDisplay({ boardId, currentUserColor = "#FF6B6B" }: ActiveCursorDisplayProps) {
  const { userId } = useAuthUser();
  const activeCursors = useQuery(api.cursors.getActiveCursors, { boardId }) || [];
  const updateCursor = useMutation(api.cursors.updateCursorPosition);

  // Filter out own cursor
  const otherCursors = (activeCursors as any[]).filter((c) => c.userId !== userId);

  // Track mouse movement
  useEffect(() => {
    let lastUpdate = 0;

    const handleMouseMove = (e: MouseEvent) => {
      if (!userId) return;

      // Debounce cursor updates to every 100ms
      const now = Date.now();
      if (now - lastUpdate > 100) {
        updateCursor({
          boardId,
          userId,
          x: e.clientX,
          y: e.clientY,
        } as any);
        lastUpdate = now;
      }
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [userId, boardId, updateCursor]);

  return (
    <>
      {/* Render other users' cursors */}
      {otherCursors.map((cursor: Cursor) => (
        <div key={cursor._id} className="fixed pointer-events-none z-40">
          {/* Cursor pointer */}
          <div
            style={{
              left: `${cursor.x}px`,
              top: `${cursor.y}px`,
              width: "24px",
              height: "32px",
            }}
            className="absolute"
          >
            {/* SVG cursor */}
            <svg
              width="24"
              height="32"
              viewBox="0 0 24 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M0 0L0 24L6 18H12L0 0Z"
                fill={cursor.userColor}
              />
              <path
                d="M0 0L0 24L6 18H12L0 0Z"
                stroke="white"
                strokeWidth="1"
              />
            </svg>

            {/* Name label */}
            <div
              className="absolute left-6 top-6 px-2 py-1 rounded text-xs font-medium text-white whitespace-nowrap shadow-lg"
              style={{
                backgroundColor: cursor.userColor,
              }}
            >
              {cursor.userName}
            </div>
          </div>
        </div>
      ))}

      {/* Show count of active users */}
      {otherCursors.length > 0 && (
        <div className="fixed bottom-4 right-4 z-40 bg-white rounded-lg shadow-lg p-3">
          <div className="text-xs font-medium text-gray-700 mb-2">
            Active Users ({otherCursors.length})
          </div>
          <div className="space-y-1">
            {otherCursors.map((cursor: Cursor) => (
              <div key={cursor._id} className="flex items-center gap-2 text-xs">
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: cursor.userColor }}
                />
                <span className="text-gray-600">{cursor.userName}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
