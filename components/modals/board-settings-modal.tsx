"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { X, Archive, Download, Copy, Trash2, Save } from "lucide-react";
import { toast } from "sonner";

interface BoardSettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  boardId: Id<"boards">;
  isOwner: boolean;
  onBoardUpdated?: () => void;
}

export function BoardSettingsModal({
  open,
  onOpenChange,
  boardId,
  isOwner,
  onBoardUpdated,
}: BoardSettingsModalProps) {
  const boardSettings = useQuery(api.boardsettings.getBoardSettings, { id: boardId });
  const exportBoard = useQuery(api.boardsettings.exportBoardAsJSON, { id: boardId });
  
  const updateSettings = useMutation(api.boardsettings.updateBoardSettings);
  const archiveBoard = useMutation(api.boardsettings.archiveBoard);
  const duplicateBoard = useMutation(api.boardsettings.duplicateBoard);

  const [title, setTitle] = useState(boardSettings?.title || "");
  const [description, setDescription] = useState(boardSettings?.description || "");
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    if (boardSettings) {
      setTitle(boardSettings.title);
      setDescription(boardSettings.description || "");
    }
  }, [boardSettings]);

  const handleSaveSettings = async () => {
    if (!title.trim()) {
      toast.error("Nama board tidak boleh kosong");
      return;
    }

    setLoading(true);
    try {
      await updateSettings({
        id: boardId,
        title: title.trim(),
        description: description.trim(),
      });
      toast.success("Board settings berhasil disimpan");
      onBoardUpdated?.();
    } catch (error: any) {
      toast.error(error?.message || "Gagal menyimpan settings");
    } finally {
      setLoading(false);
    }
  };

  const handleArchiveBoard = async () => {
    if (!confirm("Yakin ingin mengarchive board ini?")) return;

    setLoading(true);
    try {
      await archiveBoard({ id: boardId });
      toast.success("Board berhasil diarchive");
      onOpenChange(false);
      onBoardUpdated?.();
    } catch (error: any) {
      toast.error(error?.message || "Gagal mengarchive board");
    } finally {
      setLoading(false);
    }
  };

  const handleDuplicateBoard = async () => {
    setLoading(true);
    try {
      const newBoardId = await duplicateBoard({ boardId });
      toast.success("Board berhasil diduplicate");
      onOpenChange(false);
      onBoardUpdated?.();
    } catch (error: any) {
      toast.error(error?.message || "Gagal menduplicate board");
    } finally {
      setLoading(false);
    }
  };

  const handleExportJSON = () => {
    if (!exportBoard) return;

    const dataStr = JSON.stringify(exportBoard, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `board-${boardId}-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Board berhasil diexport");
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
          >
            {/* Header */}
            <div className="sticky top-0 bg-white border-b p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold">Board Settings</h2>
              <button
                onClick={() => onOpenChange(false)}
                className="p-1 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Board Info Section */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Informasi Board</h3>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nama Board
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    disabled={!isOwner}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Deskripsi
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={!isOwner}
                    placeholder="Deskripsi board (optional)"
                    rows={4}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                  />
                </div>

                {boardSettings?.stats && (
                  <div className="grid grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-sm text-gray-600">Kolom</p>
                      <p className="text-2xl font-bold">{boardSettings.stats.totalColumns}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Kartu</p>
                      <p className="text-2xl font-bold">{boardSettings.stats.totalCards}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Kolaborator</p>
                      <p className="text-2xl font-bold">{boardSettings.stats.totalMembers}</p>
                    </div>
                  </div>
                )}

                {isOwner && (
                  <Button
                    onClick={handleSaveSettings}
                    disabled={loading}
                    className="w-full gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {loading ? "Menyimpan..." : "Simpan Perubahan"}
                  </Button>
                )}
              </div>

              {/* Actions Section */}
              {isOwner && (
                <div className="border-t pt-6 space-y-4">
                  <h3 className="text-lg font-semibold">Aksi</h3>

                  <Button
                    variant="outline"
                    onClick={handleDuplicateBoard}
                    disabled={loading}
                    className="w-full gap-2 justify-start"
                  >
                    <Copy className="w-4 h-4" />
                    Duplicate Board
                  </Button>

                  <Button
                    variant="outline"
                    onClick={handleExportJSON}
                    disabled={!exportBoard}
                    className="w-full gap-2 justify-start"
                  >
                    <Download className="w-4 h-4" />
                    Export as JSON
                  </Button>

                  <Button
                    variant="outline"
                    onClick={handleArchiveBoard}
                    disabled={loading}
                    className="w-full gap-2 justify-start text-orange-600 hover:text-orange-700"
                  >
                    <Archive className="w-4 h-4" />
                    Archive Board
                  </Button>

                  <Button
                    variant="destructive"
                    disabled={loading}
                    className="w-full gap-2 justify-start"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Board
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
