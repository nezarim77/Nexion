"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Calendar, X, Check, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";

interface CardDueDateProps {
  cardId: Id<"cards">;
  boardId: Id<"boards">;
}

export function CardDueDate({ cardId, boardId }: CardDueDateProps) {
  const dueDate = useQuery(api.duedates.getCardDueDate, { cardId });
  const setDueDate = useMutation(api.duedates.setCardDueDate);
  const removeDueDate = useMutation(api.duedates.removeDueDate);
  const completeDueDate = useMutation(api.duedates.completeDueDate);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(
    dueDate?.dueDate ? new Date(dueDate.dueDate).toISOString().split("T")[0] : ""
  );

  React.useEffect(() => {
    if (dueDate?.dueDate) {
      setSelectedDate(new Date(dueDate.dueDate).toISOString().split("T")[0]);
    }
  }, [dueDate?.dueDate]);

  const handleSetDueDate = async () => {
    if (!selectedDate) {
      toast.error("Pilih tanggal terlebih dahulu");
      return;
    }

    try {
      const date = new Date(selectedDate);
      await setDueDate({
        cardId,
        boardId,
        dueDate: date.getTime(),
      });
      setShowDatePicker(false);
      toast.success("Due date berhasil diset");
    } catch (error: any) {
      toast.error(error?.message || "Gagal mengset due date");
    }
  };

  const handleRemoveDueDate = async () => {
    if (!dueDate?._id) return;
    try {
      await removeDueDate({ dueDateId: dueDate._id });
      toast.success("Due date dihapus");
    } catch (error: any) {
      toast.error(error?.message || "Gagal menghapus due date");
    }
  };

  const handleCompleteDueDate = async () => {
    if (!dueDate?._id) return;
    try {
      await completeDueDate({ dueDateId: dueDate._id });
      toast.success("Task selesai!");
    } catch (error: any) {
      toast.error(error?.message || "Gagal menyelesaikan task");
    }
  };

  const isOverdue =
    dueDate && dueDate.dueDate < Date.now() && !dueDate.completed;
  const isCompleted = dueDate?.completed;
  const daysUntilDue = dueDate
    ? Math.ceil((dueDate.dueDate - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString("id-ID", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="space-y-2">
      {dueDate && !isCompleted ? (
        // Show existing due date
        <div
          className={clsx(
            "flex items-center gap-2 p-2 rounded-lg text-sm",
            isOverdue
              ? "bg-red-100 border border-red-300"
              : daysUntilDue && daysUntilDue <= 3
              ? "bg-yellow-100 border border-yellow-300"
              : "bg-blue-100 border border-blue-300"
          )}
        >
          {isOverdue && <AlertCircle className="w-4 h-4 text-red-600" />}
          {!isOverdue && <Calendar className="w-4 h-4 text-blue-600" />}

          <span className={isOverdue ? "text-red-700 font-medium" : "text-blue-700"}>
            {isOverdue ? "OVERDUE: " : ""}
            {formatDate(dueDate.dueDate)}
            {!isOverdue && daysUntilDue !== null && (
              <span className="text-xs ml-1">({daysUntilDue} hari)</span>
            )}
          </span>

          <div className="ml-auto flex gap-1">
            <button
              onClick={handleCompleteDueDate}
              className="p-1 hover:bg-white rounded"
              title="Mark as done"
            >
              <Check className="w-4 h-4 text-green-600" />
            </button>
            <button
              onClick={handleRemoveDueDate}
              className="p-1 hover:bg-white rounded"
              title="Remove due date"
            >
              <X className="w-4 h-4 text-gray-600" />
            </button>
          </div>
        </div>
      ) : isCompleted ? (
        // Show completed state
        <div className="flex items-center gap-2 p-2 rounded-lg bg-green-100 border border-green-300 text-sm">
          <Check className="w-4 h-4 text-green-600" />
          <span className="text-green-700 line-through">
            {formatDate(dueDate.dueDate)}
          </span>
          <button
            onClick={handleRemoveDueDate}
            className="ml-auto p-1 hover:bg-white rounded"
          >
            <X className="w-4 h-4 text-gray-600" />
          </button>
        </div>
      ) : (
        // Show add due date button
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowDatePicker(!showDatePicker)}
          className="gap-2 w-full justify-center"
        >
          <Calendar className="w-4 h-4" /> Add Due Date
        </Button>
      )}

      {showDatePicker && !isCompleted && (
        <div className="flex gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="flex-1 px-2 py-1 border rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <Button
            size="sm"
            onClick={handleSetDueDate}
            variant="default"
          >
            Set
          </Button>
        </div>
      )}
    </div>
  );
}
