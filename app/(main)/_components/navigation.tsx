"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuthUser } from "@/hooks/useAuthUser";
import { useBoardCache } from "@/app/providers/BoardCacheProvider";

import { ChevronDown, ChevronRight, LayoutDashboard, Trash2, X } from "lucide-react";
import { UserButton } from "@clerk/nextjs";

export default function Navigation({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();

  // Responsive nav: use md:h-auto so on mobile it occupies full screen height, but on desktop it flows with layout

  const { ready, isSignedIn, userId } = useAuthUser();
  const { getMergedBoards, optimisticBoards } = useBoardCache();
  const [openPinned, setOpenPinned] = useState(true);

  // Ambil boards via Convex query hanya kalau ready & signed in
  const serverBoards = useQuery(api.boards.get, !ready || !isSignedIn ? "skip" : { userId }) || [];
  const boards = getMergedBoards(serverBoards);

  console.log("[navigation] userId:", userId, "boards.length:", boards.length, "optimistic:", optimisticBoards.length);
  const pinnedBoards = boards.filter((b) => b.pinned);

  // Loading / belum login
  if (!ready) {
    return (
      <nav className="w-64 bg-white border-r h-screen flex flex-col p-4">
        <p className="text-sm text-muted-foreground">Loading user...</p>
      </nav>
    );
  }

  if (!isSignedIn) {
    return (
      <nav className="w-64 bg-white border-r h-screen flex flex-col p-4">
        <p className="text-sm text-muted-foreground">Login untuk melihat boards...</p>
      </nav>
    );
  }

  return (
    <nav className="w-64 bg-white border-r h-[100dvh] md:h-auto flex flex-col">

      {/* Header */}
      <div className="p-4 border-b flex items-center justify-between">
        <h1 className="font-bold text-xl">My Boards</h1>
        <div className="flex items-center gap-2">
          <UserButton />
          {/* Close button for mobile */}
          <button
            onClick={() => onClose?.()}
            className="p-2 rounded-md hover:bg-gray-100 md:hidden"
            aria-label="Close sidebar"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Pinned Boards */}
      <div
        className="px-4 py-2 text-sm font-medium flex items-center justify-between cursor-pointer"
        onClick={() => setOpenPinned(!openPinned)}
      >
        <span> Pinned Board</span>
        {openPinned ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
      </div>

      {openPinned && (
        <div className="space-y-1 px-4 mb-4">
          {pinnedBoards.length === 0 ? (
            <p className="text-xs text-muted-foreground pl-2">Tidak ada board yang disematkan.</p>
          ) : (
            pinnedBoards.map((board) => (
              <Link
                key={board._id}
                href={`/boards/${board._id}`}
                className={`block py-1.5 px-2 rounded-md text-sm hover:bg-accent ${
                  pathname === `/boards/${board._id}` ? "bg-accent" : ""
                }`}
              >
                {board.title}
              </Link>
            ))
          )}
        </div>
      )}

      {/* All Boards */}
      <div className="px-4 py-2 text-sm font-medium">Semua Board</div>

      <div className="flex-1 overflow-y-auto space-y-1 px-4">
        {boards.length === 0 ? (
          <p className="text-sm text-muted-foreground pl-2">Belum ada board.</p>
        ) : (
          boards.map((board) => (
            <Link
              key={board._id}
              href={`/boards/${board._id}`}
              className={`block py-1.5 px-2 rounded-md text-sm hover:bg-accent ${
                pathname === `/boards/${board._id}` ? "bg-accent" : ""
              }`}
            >
              <div className="flex items-center gap-2">
                <LayoutDashboard size={15} />
                {board.title}
              </div>
            </Link>
          ))
        )}
      </div>

      {/* Bottom menu: Trash */}
      <div className="mt-auto border-t p-4 flex flex-col gap-2">
        <Link
          href="/trash"
          className={`flex items-center gap-3 py-2 px-3 rounded-md text-sm hover:bg-gray-100 transition ${
            pathname === "/trash" ? "bg-gray-100" : ""
          }`}
        >
          <Trash2 size={18} />
          <span>Sampah</span>
        </Link>
      </div>
    </nav>
  );
}
