"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

import { Button } from "@/components/ui/button";
import CreateColumnModal from "@/components/modals/create-column-modal";
import CreateCardModal from "@/components/modals/create-card-modal";
import { CollaborationModal } from "@/components/modals/collaboration-modal";
import { BoardDetailModal } from "@/components/modals/board-detail-modal";
import { BoardEditModal } from "@/components/modals/board-edit-modal";
import { TrashConfirmModal } from "@/components/modals/trash-confirm-modal";
import { Column } from "./components/column";
import { ArrowLeft, Info, Settings } from "lucide-react";
import { toast } from "sonner";
import { useAuthUser } from "@/hooks/useAuthUser";

import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
  ResponderProvided,
} from "@hello-pangea/dnd";

export default function BoardPageClient() {
  const params = useParams();
  const router = useRouter();
  const boardId = (params as any).boardId as Id<"boards">;
  const { ready, isSignedIn, userId } = useAuthUser();

  // Skip query if auth not ready or user not signed in
  // No need to send userId; server uses its own auth context
  const board = useQuery(
    api.boards.getBoard,
    !ready || !isSignedIn ? "skip" : { id: boardId }
  );
  const columnsQuery = useQuery(
    api.boards.getColumnsWithCards,
    !ready || !isSignedIn ? "skip" : { boardId }
  ) || [];
  const collaborators = useQuery(
    api.collaborations.getBoardCollaborators,
    !ready || !isSignedIn ? "skip" : { boardId }
  ) || [];
  const ownerUser = useQuery(
    api.users.getUserByClerkId,
    board && board.userId ? { clerkId: board.userId } : "skip"
  );

  const moveCardMutation = useMutation(api.boards.moveCard);
  const moveColumnMutation = useMutation(api.columns.move);
  const moveToTrashMutation = useMutation(api.boards.moveToTrash);
  const updateBoard = useMutation(api.boards.update);

  const [openCreateColumn, setOpenCreateColumn] = useState(false);
  const [openCreateCard, setOpenCreateCard] = useState(false);
  const [openBoardDetail, setOpenBoardDetail] = useState(false);
  const [openBoardEdit, setOpenBoardEdit] = useState(false);
  const [openTrashConfirm, setOpenTrashConfirm] = useState(false);
  const [selectedColumnId, setSelectedColumnId] = useState<string | null>(null);
  const [localColumns, setLocalColumns] = useState<any[] | null>(null);

  useEffect(() => {
    setLocalColumns(columnsQuery as any[]);
  }, [columnsQuery]);

  const handleColumnCreated = (inserted: any) => {
    const id = inserted?._id ?? inserted;
    if (!id) return;

    setLocalColumns((prev) => {
      const next = Array.isArray(prev) ? [...prev] : [];
      if (typeof inserted === "object" && inserted._id) {
        return [...next, inserted];
      }
      return [
        ...next,
        {
          _id: id,
          title: inserted?.title ?? "Kolom Baru",
          color: inserted?.color ?? "#ffffffff",
          order: next.length,
          cards: [],
        },
      ];
    });

    toast.success("Kolom dibuat");
  };

  const handleDeleteBoard = async () => {
    setOpenTrashConfirm(true);
  };

  const handleConfirmTrash = async () => {
    try {
      await moveToTrashMutation({ id: boardId, userId: userId || undefined } as any);
      toast.success("Board dipindahkan ke sampah");
      setOpenTrashConfirm(false);
      router.push("/boards");
    } catch (error: any) {
      toast.error(error?.message || "Gagal memindahkan board ke sampah");
      setOpenTrashConfirm(false);
    }
  };

  const handleUpdateBoard = async (data: any) => {
    try {
      await updateBoard({
        id: boardId,
        userId: userId || undefined,
        ...data,
      } as any);
      toast.success("Board berhasil diperbarui");
    } catch (error: any) {
      toast.error(error?.message || "Gagal memperbarui board");
      throw error;
    }
  };

  const boardTitle = board ? (board as any).title ?? "Tanpa Judul" : "Memuat...";

  // Drag & Drop handler
  const onDragEnd = async (result: DropResult, provided: ResponderProvided) => {
    const { source, destination, draggableId, type } = result;
    if (!destination) return;

    // Column reorder
    if (type === "COLUMN") {
      const fromIndex = source.index;
      const toIndex = destination.index;
      if (fromIndex === toIndex) return;

      setLocalColumns((prev) => {
        if (!prev) return prev;
        const copy = [...prev];
        const [moving] = copy.splice(fromIndex, 1);
        copy.splice(toIndex, 0, moving);
        return copy.map((c, i) => ({ ...c, order: i }));
      });

      try {
        await moveColumnMutation({
          id: draggableId as Id<"columns">,
          position: toIndex,
          userId: userId || undefined,
        });
      } catch {
        setLocalColumns(columnsQuery as any[]);
      }
      return;
    }

    // Card reorder / move
    const fromColumnId = source.droppableId;
    const toColumnId = destination.droppableId;
    const fromIndex = source.index;
    const toIndex = destination.index;
    if (fromColumnId === toColumnId && fromIndex === toIndex) return;

    setLocalColumns((prev) => {
      if (!prev) return prev;
      const copy = structuredClone(prev) as any[];
      const srcCol = copy.find((c) => String(c._id) === String(fromColumnId));
      const dstCol = copy.find((c) => String(c._id) === String(toColumnId));
      if (!srcCol || !dstCol) return prev;

      const [moving] = srcCol.cards.splice(fromIndex, 1);
      dstCol.cards.splice(toIndex, 0, moving);

      for (let i = 0; i < srcCol.cards.length; i++) srcCol.cards[i].order = i;
      for (let i = 0; i < dstCol.cards.length; i++) dstCol.cards[i].order = i;

      return copy;
    });

    try {
      await moveCardMutation({
        id: draggableId as Id<"cards">,
        columnId: toColumnId as Id<"columns">,
        position: toIndex,
        userId: userId || undefined,
      });
    } catch {
      setLocalColumns(columnsQuery as any[]);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 overflow-x-hidden">
      {/* Secondary Navbar (dibawah main navbar) */}
      <header
  className="
    fixed
    top-12 md:top-14
    left-0 right-0
    z-30
    bg-gray-50
    border-b
    h-12 md:h-14
    w-screen
  "
>


        <div className="w-full px-4 py-2 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/boards")}
              className="p-2 rounded-md hover:bg-gray-100"
              aria-label="Kembali ke boards"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg sm:text-2xl font-bold truncate max-w-[60vw]">{boardTitle}</h1>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setOpenBoardDetail(true)}
              className="gap-2"
            >
              <Info className="w-4 h-4" /> <span className="hidden sm:inline">Detail</span>
            </Button>

            {board?.userId === userId && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setOpenBoardEdit(true)}
                  className="gap-2"
                >
                  <Settings className="w-4 h-4" /> <span className="hidden sm:inline">Edit</span>
                </Button>

                {/* Collaboration modal component already renders control */}
                <div>
                  <CollaborationModal
                    boardId={boardId}
                    boardTitle={boardTitle}
                    isOwner={true}
                  />
                </div>

                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleDeleteBoard}
                >
                  <span className="hidden sm:inline">Hapus Board</span>
                  <span className="sm:hidden">Hapus</span>
                </Button>
              </>
            )}

            {board?.userId !== userId && (
              <div className="text-sm text-gray-600 italic hidden sm:block">Anda adalah kolaborator</div>
            )}
          </div>
        </div>
      </header>

      {/* Modals */}
      <CreateColumnModal
        open={openCreateColumn}
        onOpenChange={setOpenCreateColumn}
        boardId={boardId}
        onCreated={handleColumnCreated}
      />
      <CreateCardModal
        open={openCreateCard}
        onOpenChange={setOpenCreateCard}
        columnId={selectedColumnId ?? ""}
        onCreated={() => toast.success("Kartu dibuat")}
      />
      {(() => {
        const columnCount = Array.isArray(localColumns)
          ? localColumns.length
          : Array.isArray(columnsQuery)
          ? columnsQuery.length
          : 0;
        const cardCount = Array.isArray(localColumns)
          ? localColumns.reduce((sum, c) => sum + ((c.cards && c.cards.length) || 0), 0)
          : Array.isArray(columnsQuery)
          ? columnsQuery.reduce((sum: number, c: any) => sum + ((c.cards && c.cards.length) || 0), 0)
          : 0;

        return (
          <BoardDetailModal
            open={openBoardDetail}
            onOpenChange={setOpenBoardDetail}
            board={board}
            collaborators={collaborators}
            isOwner={board?.userId === userId}
            ownerName={ownerUser?.name || "Unknown"}
            onEdit={() => setOpenBoardEdit(true)}
            columnCount={columnCount}
            cardCount={cardCount}
          />
        );
      })()}
      <BoardEditModal
        open={openBoardEdit}
        onOpenChange={setOpenBoardEdit}
        board={board}
        onUpdate={handleUpdateBoard}
      />

      <TrashConfirmModal
        open={openTrashConfirm}
        onOpenChange={setOpenTrashConfirm}
        boardTitle={boardTitle}
        onConfirm={handleConfirmTrash}
      />

      {/* Board area with DnD */}
      <div className="pt-24 md:pt-28">
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="board-columns" direction="horizontal" type="COLUMN">
            {(provided) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className="flex gap-6 overflow-x-auto pb-6 p-6 w-full max-w-full"
                style={{ WebkitOverflowScrolling: "touch" as any }}
              >
              {(localColumns ?? []).map((col: any, colIndex: number) => (
                <Draggable key={String(col._id)} draggableId={String(col._id)} index={colIndex}>
                  {(prov) => (
                    <div
                      ref={prov.innerRef}
                      {...prov.draggableProps}
                      style={{ ...prov.draggableProps.style }}
                      className="flex-shrink-0 w-80"
                    >
                      <div {...prov.dragHandleProps}>
                        <Column
                          column={col}
                          cards={col.cards || []}
                          boardId={boardId}
                          onOpenCreateCard={() => {
                            setSelectedColumnId(String(col._id));
                            setOpenCreateCard(true);
                          }}
                        />
                      </div>
                    </div>
                  )}
                </Draggable>
              ))}

              {provided.placeholder}

              <div className="flex-shrink-0 w-64">
                <div className="rounded-lg p-4 border border-dashed h-full flex items-center justify-center">
                  <Button variant="outline" onClick={() => setOpenCreateColumn(true)}>+ Tambah Kolom</Button>
                </div>
              </div>
            </div>
          )}
        </Droppable>
      </DragDropContext>
      </div>
    </div>
  );
}