// app/(main)/(routes)/boards/[boardId]/components/column.tsx
"use client";

import { CardItem } from "./card";
import { Button } from "@/components/ui/button";
import { PlusCircle, Trash, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Id } from "@/convex/_generated/dataModel";
import { Droppable, Draggable } from "@hello-pangea/dnd";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuthUser } from "@/hooks/useAuthUser";
import ColumnDetailModal from "@/app/(main)/_components/column-detail-modal";
import { useState } from "react";

interface ColumnProps {
  column: {
    _id: Id<"columns">;
    title: string;
    color?: string;
    order?: number;
  };
  // parent can pass cards (from getColumnsWithCards)
  cards?: any[];
  boardId?: Id<"boards">;
  onOpenCreateCard?: () => void;
}

export const Column = ({ column, cards = [], boardId, onOpenCreateCard }: ColumnProps) => {
  const { userId } = useAuthUser();
  const [openEdit, setOpenEdit] = useState(false);
  // fallback mutations (for delete)
  const deleteColumn = useMutation(api.columns.deleteColumn);

  const handleDeleteColumn = async () => {
    const confirmDelete = confirm(
      `Yakin ingin menghapus kolom "${column.title}" beserta semua kartunya?`
    );
    if (!confirmDelete) return;

    try {
      await deleteColumn({ columnId: column._id, userId: userId || undefined });
      toast.success("Kolom berhasil dihapus!");
    } catch (error) {
      console.error(error);
      toast.error("Gagal menghapus kolom");
    }
  };

  return (
    <div className="rounded-lg p-4 w-64 flex-shrink-0 border" style={{ backgroundColor: column.color || "#ffffffff" }}>
      <div className="flex justify-between items-center mb-3">
        <h2 className="text-lg font-semibold">{column.title}</h2>
        <div className="flex items-center gap-2">
          <button onClick={() => setOpenEdit(true)} title="Edit kolom">
            <Pencil className="w-4 h-4 text-gray-600 hover:text-gray-800" />
          </button>
          <button onClick={handleDeleteColumn} title="Hapus kolom">
            <Trash className="w-4 h-4 text-red-500 hover:text-red-600" />
          </button>
        </div>
      </div>

      {/* Cards Droppable area */}
      <Droppable droppableId={String(column._id)} type="CARD">
        {(provided) => (
          <div ref={provided.innerRef} {...provided.droppableProps} className="flex flex-col gap-2 min-h-[60px]">
            {cards.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">Tidak ada kartu</p>
            ) : (
              cards.map((card: any, idx: number) => (
                <Draggable key={String(card._id)} draggableId={String(card._id)} index={idx}>
                  {(prov) => (
                    <div
                      ref={prov.innerRef}
                      {...prov.draggableProps}
                      {...prov.dragHandleProps}
                    >
                      <CardItem card={card} boardId={boardId} />
                    </div>
                  )}
                </Draggable>
              ))
            )}

            {provided.placeholder}
          </div>
        )}
      </Droppable>

      <div className="mt-3">
        <Button
          onClick={() => onOpenCreateCard && onOpenCreateCard()}
          variant="outline"
          size="sm"
          className="w-full flex items-center gap-1"
        >
          <PlusCircle className="w-4 h-4" />
          Tambah Kartu
        </Button>
      </div>
      <ColumnDetailModal column={column} open={openEdit} onClose={() => setOpenEdit(false)} />
    </div>
  );
};
