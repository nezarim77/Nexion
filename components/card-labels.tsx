"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { X, Plus } from "lucide-react";
import { toast } from "sonner";

interface CardLabelsProps {
  cardId: Id<"cards">;
  boardId: Id<"boards">;
}

const LABEL_COLORS = [
  "#EF4444", // red
  "#F97316", // orange
  "#EAB308", // yellow
  "#22C55E", // green
  "#06B6D4", // cyan
  "#3B82F6", // blue
  "#8B5CF6", // purple
  "#EC4899", // pink
  "#6366F1", // indigo
  "#14B8A6", // teal
];

export function CardLabels({ cardId, boardId }: CardLabelsProps) {
  const cardLabels = useQuery(api.labels.getCardLabels, { cardId }) || [];
  const boardLabels = useQuery(api.labels.getBoardLabels, { boardId }) || [];
  
  const addLabel = useMutation(api.labels.addLabelToCard);
  const removeLabel = useMutation(api.labels.removeLabelFromCard);

  const [showDropdown, setShowDropdown] = useState(false);
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0]);

  const handleAddLabel = async () => {
    if (!newLabelName.trim()) {
      toast.error("Nama label tidak boleh kosong");
      return;
    }

    try {
      await addLabel({
        cardId,
        boardId,
        name: newLabelName.trim(),
        color: newLabelColor,
      });
      setNewLabelName("");
      toast.success("Label ditambahkan");
    } catch (error: any) {
      toast.error(error?.message || "Gagal menambahkan label");
    }
  };

  const handleRemoveLabel = async (labelId: Id<"cardLabels">) => {
    try {
      await removeLabel({ labelId });
      toast.success("Label dihapus");
    } catch (error: any) {
      toast.error(error?.message || "Gagal menghapus label");
    }
  };

  const handleSelectExistingLabel = async (label: any) => {
    try {
      await addLabel({
        cardId,
        boardId,
        name: label.name,
        color: label.color,
      });
      setShowDropdown(false);
      toast.success("Label ditambahkan");
    } catch (error: any) {
      toast.error(error?.message || "Label sudah ada pada card ini");
    }
  };

  const existingLabelNames = cardLabels.map((l: any) => l.name);

  return (
    <div className="space-y-2">
      {/* Existing labels on card */}
      <div className="flex flex-wrap gap-2">
        {(cardLabels as any[]).map((label) => (
          <div
            key={label._id}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium text-white"
            style={{ backgroundColor: label.color }}
          >
            {label.name}
            <button
              onClick={() => handleRemoveLabel(label._id)}
              className="ml-1 hover:opacity-80"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Add label button */}
      <div className="relative">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowDropdown(!showDropdown)}
          className="gap-1"
        >
          <Plus className="w-3 h-3" /> Add Label
        </Button>

        {showDropdown && (
          <div className="absolute top-full mt-2 left-0 bg-white border rounded-lg shadow-lg p-3 w-64 z-10">
            {/* Existing labels from board */}
            <div className="mb-3">
              <p className="text-xs font-semibold text-gray-600 mb-2">Available Labels:</p>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {boardLabels
                  .filter((l: any) => !existingLabelNames.includes(l.name))
                  .map((label: any) => (
                    <button
                      key={`${label.name}-${label.color}`}
                      onClick={() => handleSelectExistingLabel(label)}
                      className="w-full text-left px-2 py-1 rounded hover:bg-gray-100 text-xs flex items-center gap-2"
                    >
                      <div
                        className="w-3 h-3 rounded"
                        style={{ backgroundColor: label.color }}
                      />
                      {label.name}
                    </button>
                  ))}
                {boardLabels.filter((l: any) => !existingLabelNames.includes(l.name))
                  .length === 0 && (
                  <p className="text-xs text-gray-500">No available labels</p>
                )}
              </div>
            </div>

            <div className="border-t pt-3">
              <p className="text-xs font-semibold text-gray-600 mb-2">Create New Label:</p>
              <input
                type="text"
                value={newLabelName}
                onChange={(e) => setNewLabelName(e.target.value)}
                placeholder="Label name"
                className="w-full px-2 py-1 border rounded text-xs mb-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />

              <div className="flex gap-1 mb-2">
                {LABEL_COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => setNewLabelColor(color)}
                    className={`w-6 h-6 rounded border-2 ${
                      newLabelColor === color ? "border-gray-800" : "border-transparent"
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>

              <Button
                size="sm"
                onClick={handleAddLabel}
                className="w-full text-xs"
              >
                Create & Add Label
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
