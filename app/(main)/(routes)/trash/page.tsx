"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAuthUser } from "@/hooks/useAuthUser";

import { Button } from "@/components/ui/button";
import { ArrowLeft, Trash2, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import clsx from "clsx";
import { toast } from "sonner";

export default function TrashPage() {
  const router = useRouter();
  const { ready, isSignedIn, userId } = useAuthUser();

  // Query deleted boards
  const deletedBoards = useQuery(
    api.boards.getDeletedBoards,
    !ready || !isSignedIn || !userId ? "skip" : { userId }
  ) || [];

  const restoreFromTrash = useMutation(api.boards.restoreFromTrash);
  const permanentlyDelete = useMutation(api.boards.permanentlyDeleteBoard);

  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRestore = async (boardId: Id<"boards">) => {
    setLoading(true);
    try {
      await restoreFromTrash({ id: boardId, userId: userId || undefined } as any);
      toast.success("Board berhasil dipulihkan");
    } catch (error: any) {
      toast.error(error?.message || "Gagal memulihkan board");
    } finally {
      setLoading(false);
    }
  };

  const handlePermanentDelete = async (boardId: Id<"boards">) => {
    setLoading(true);
    try {
      await permanentlyDelete({ id: boardId, userId: userId || undefined } as any);
      toast.success("Board dihapus secara permanen");
      setConfirmDelete(null);
    } catch (error: any) {
      toast.error(error?.message || "Gagal menghapus board");
    } finally {
      setLoading(false);
    }
  };

  if (!ready) return <div className="p-6">Loading...</div>;
  if (!isSignedIn) return <div className="p-6">Silakan login untuk melihat sampah</div>;

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto p-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6 mt-4">
        <button
          onClick={() => router.push("/boards")}
          className="p-1 rounded hover:bg-gray-100"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-3xl font-bold">Sampah</h1>
      </div>

      {/* Content */}
      {deletedBoards.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center">
          <motion.img
                    src="/Enemy_Lordly_Trashcan.webp"
                    alt="welcome"
                    className="w-60 h-60 object-contain mb-6"
                    animate={{
                      y: [0, -10, 0],
                      rotate: [0, 2, 0, -2, 0],
                    }}
                    transition={{
                      repeat: Infinity,
                      duration: 4,
                      ease: "easeInOut",
                    }}
                  />
          <h2 className="text-2xl font-semibold text-gray-800 mb-2">Sampah Kosong</h2>
          <p className="text-gray-600 text-center max-w-sm mb-6">
            Board yang dihapus akan muncul di sini. Anda dapat memulihkan atau menghapus secara permanen.
          </p>
          <Button onClick={() => router.push("/boards")} className="bg-blue-600 hover:bg-blue-700 text-white">
            Kembali ke Boards
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {deletedBoards.map((board: any) => (
            <motion.div
              key={board._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="border rounded-lg p-4 bg-white shadow-sm hover:shadow-md transition-shadow"
            >
              {/* Board image or color */}
              {board.imageUrl ? (
                <img
                  src={board.imageUrl}
                  alt={board.title}
                  className="w-full h-40 object-cover rounded-lg mb-4"
                />
              ) : (
                <div
                  className="w-full h-40 rounded-lg mb-4"
                  style={{ backgroundColor: board.color || "#f5f5f5" }}
                />
              )}

              {/* Board info */}
              <h3 className="font-semibold text-lg text-gray-800 mb-2 truncate">
                {board.title}
              </h3>
              <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                {board.description || "Tanpa deskripsi"}
              </p>

              {/* Deleted date */}
              <p className="text-xs text-gray-500 mb-4">
                Dihapus: {new Date(board.deletedAt).toLocaleDateString("id-ID")}
              </p>

              {/* Actions */}
              <div className="flex gap-2">
                <Button
                  onClick={() => handleRestore(board._id)}
                  disabled={loading}
                  size="sm"
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Pulihkan
                </Button>
                <Button
                  onClick={() => setConfirmDelete(board._id)}
                  disabled={loading}
                  variant="destructive"
                  size="sm"
                  className="flex-1"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Hapus
                </Button>
              </div>

              {/* Confirm permanent delete */}
              {confirmDelete === board._id && (
                <motion.div
                  className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                >
                  <p className="text-xs text-red-700 mb-3">
                    <span className="font-semibold">Perhatian:</span> Tindakan ini tidak dapat dibatalkan. Board dan semua isinya akan dihapus secara permanen.
                  </p>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setConfirmDelete(null)}
                      disabled={loading}
                      size="sm"
                      variant="outline"
                      className="flex-1"
                    >
                      Batal
                    </Button>
                    <Button
                      onClick={() => handlePermanentDelete(board._id)}
                      disabled={loading}
                      size="sm"
                      variant="destructive"
                      className="flex-1"
                    >
                      {loading ? "Menghapus..." : "Hapus Permanen"}
                    </Button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
