"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Edit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import clsx from "clsx";

interface BoardDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  board: any;
  ownerName?: string;
  collaborators?: any[];
  isOwner: boolean;
  onEdit: () => void;
  columnCount?: number;
  cardCount?: number;
}

export function BoardDetailModal({
  open,
  onOpenChange,
  board,
  ownerName = "Unknown",
  collaborators = [],
  isOwner,
  onEdit,
  columnCount,
  cardCount,
}: BoardDetailModalProps) {
  if (!board) return null;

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
            transition={{ type: "spring", duration: 0.3 }}
          >
            {/* Header with close button */}
            <div className="sticky top-0 bg-white border-b p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold">{board.title}</h2>
              <div className="flex items-center gap-2">
                {isOwner && (
                  <Button
                    size="sm"
                    onClick={() => {
                      onEdit();
                      onOpenChange(false);
                    }}
                    className="gap-2"
                  >
                    <Edit2 className="w-4 h-4" /> Edit
                  </Button>
                )}
                <button
                  onClick={() => onOpenChange(false)}
                  className="p-1 rounded-lg hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Board Image */}
              {board.imageUrl && (
                <div>
                  <img
                    src={board.imageUrl}
                    alt={board.title}
                    className="w-full h-48 object-cover rounded-lg"
                  />
                </div>
              )}
              {!board.imageUrl && board.color && (
                <div
                  className="w-full h-48 rounded-lg"
                  style={{ backgroundColor: board.color }}
                />
              )}

              {/* Description */}
              {board.description && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">Deskripsi</h3>
                  <p className="text-gray-600">{board.description}</p>
                </div>
              )}

              {/* Board Color */}
              {board.color && !board.imageUrl && (
                <div className="flex items-center gap-3">
                  <h3 className="text-sm font-semibold text-gray-700">Warna Tema:</h3>
                  <div
                    className="w-8 h-8 rounded border border-gray-300"
                    style={{ backgroundColor: board.color }}
                    title={board.color}
                  />
                  <span className="text-xs text-gray-500">{board.color}</span>
                </div>
              )}

              {/* Owner Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">Informasi Pemilik</h3>
                <div>
                  <p className="text-xs text-gray-600">Pemilik Board:</p>
                  <p className="text-sm font-medium text-gray-800">{ownerName}</p>
                </div>
              </div>

              {/* Collaborators */}
              <div className="bg-blue-50 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">
                  Kolaborator ({collaborators.length})
                </h3>
                {collaborators.length > 0 ? (
                  <div className="space-y-2">
                    {collaborators.map((collab: any) => (
                      <div key={collab._id} className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-800">
                            {collab.userEmail}
                          </p>
                          <p className="text-xs text-gray-600">
                            {collab.role === "owner" ? "Pemilik" : "Kolaborator"} • Joined{" "}
                            {new Date(collab.joinedAt).toLocaleDateString("id-ID")}
                          </p>
                        </div>
                        <div
                          className={clsx(
                            "px-2 py-1 rounded text-xs font-medium",
                            collab.role === "owner"
                              ? "bg-purple-200 text-purple-800"
                              : "bg-blue-200 text-blue-800"
                          )}
                        >
                          {collab.role === "owner" ? "Pemilik" : "Kolaborator"}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-600 italic">Belum ada kolaborator</p>
                )}
              </div>

              {/* Statistics */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-green-50 rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-green-600">{typeof columnCount === "number" ? columnCount : board._columnCount || 0}</p>
                  <p className="text-xs text-gray-600 mt-1">Kolom</p>
                </div>
                <div className="bg-blue-50 rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-blue-600">{typeof cardCount === "number" ? cardCount : board._cardCount || 0}</p>
                  <p className="text-xs text-gray-600 mt-1">Kartu</p>
                </div>
                <div className="bg-orange-50 rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-orange-600">
                    {new Date(board.createdAt).toLocaleDateString("id-ID")}
                  </p>
                  <p className="text-xs text-gray-600 mt-1">Dibuat</p>
                </div>
              </div>

              {/* Created Date */}
              <div className="text-xs text-gray-500 border-t pt-4">
                <p>Dibuat: {new Date(board.createdAt).toLocaleString("id-ID")}</p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
