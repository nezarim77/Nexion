"use client";

import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Trash } from "lucide-react";
import { toast } from "sonner";
import { Id } from "@/convex/_generated/dataModel";
import { useState } from "react";
import CardDetailModal from "@/app/(main)/_components/card-detail-modal";
import { useAuthUser } from "@/hooks/useAuthUser";

interface CardProps {
  card: {
    _id: Id<"cards">;
    title: string;
    description?: string;
    color?: string;
  };
  boardId?: Id<"boards">;
}

export const CardItem = ({ card, boardId }: CardProps) => {
  const { userId } = useAuthUser();
  const deleteCard = useMutation(api.cards.remove);
  const [open, setOpen] = useState(false);

  const handleDelete = async () => {
    const confirmDelete = confirm(`Yakin ingin menghapus kartu "${card.title}"?`);
    if (!confirmDelete) return;

    try {
      await deleteCard({ id: card._id, userId: userId || undefined });
      toast.success("Kartu berhasil dihapus!");
    } catch (error) {
      console.error(error);
      toast.error("Gagal menghapus kartu");
    }
  };

  const bg = card.color || "#FFFFFF";
  const textClass = bg === "#111827" || bg === "#000000" ? "text-white" : "text-gray-800";

  return (
    <>
      <div
        onClick={() => setOpen(true)}
        className={`p-2 rounded-md shadow-sm border hover:shadow-md transition flex justify-between items-center cursor-pointer ${textClass}`}
        style={{ backgroundColor: bg }}
      >
        <p className="text-sm truncate">{card.title}</p>
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleDelete();
          }}
          title="Hapus kartu"
        >
          <Trash className="w-4 h-4 text-red-500 hover:text-red-600" />
        </button>
      </div>

      <CardDetailModal cardId={card._id} open={open} onClose={() => setOpen(false)} boardId={boardId} />
    </>
  );
};
