// app/(main)/_components/card-detail-modal.tsx

"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { api } from "@/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import {
  Loader2,
  Trash2,
  Plus,
  MessageCircle,
  Send,
  X,
  Pencil,
  Check,
  Paperclip,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import type { Id } from "@/convex/_generated/dataModel";
import { ColorPicker } from "@/components/ui/color-picker";
import CommentAttachment from "@/app/(main)/_components/comment-attachment";
import { useAuthUser } from "@/hooks/useAuthUser";
import { CardLabels } from "@/components/card-labels";
import { CardDueDate } from "@/components/card-due-date";
import { CardAttachments } from "@/components/card-attachments";

function timeAgo(timestamp: number) {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "baru saja";
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  return `${days} hari lalu`;
}

export default function CardDetailModal({
  cardId,
  open,
  onClose,
  boardId,
}: {
  cardId: string | null;
  open: boolean;
  onClose: () => void;
  boardId?: string | Id<"boards"> | null;
}) {
  const { userId, user } = useAuthUser();
  // ===== CARD DATA =====
  const singleCard = useQuery(
  api.cards.get as any,
  cardId ? { id: cardId as Id<"cards">, userId: userId || undefined } : "skip"
);


  const updateCard = useMutation(api.cards.update);
  const deleteCard = useMutation(api.cards.remove);

  const [localTitle, setLocalTitle] = useState("");
  const [localDescription, setLocalDescription] = useState("");
  const [localColor, setLocalColor] = useState("#FFFFFF");

  useEffect(() => {
    if (singleCard) {
      setLocalTitle(singleCard.title || "");
      setLocalDescription(singleCard.description || "");
      setLocalColor(singleCard.color || "#FFFFFF");
    }
  }, [singleCard]);

  const handleSave = async () => {
    if (!cardId) return;
    await updateCard({
  id: cardId as Id<"cards">,
  title: localTitle,
  description: localDescription,
  color: localColor,
  userId: userId || undefined,
});

    onClose();
  };

  const handleCardDelete = async () => {
    if (!cardId) return;
    await deleteCard({ id: cardId as Id<"cards">, userId: userId || undefined });
    onClose();
  };

  // ===== CHECKLIST =====
  const checklists = useQuery(
    api.checklist.getByCard as any,
    cardId ? { cardId: cardId as Id<"cards"> } : "skip"
  );
  const addChecklist = useMutation(api.checklist.create);
  const deleteChecklist = useMutation(api.checklist.remove);
  const addItem = useMutation(api.checklistItems.addItem);
  const toggleItem = useMutation(api.checklistItems.toggle);
  const updateItem = useMutation(api.checklistItems.update);
  const deleteItem = useMutation(api.checklistItems.remove);

  const [newChecklistTitle, setNewChecklistTitle] = useState("");
  const handleAddChecklist = async () => {
    if (!cardId || !newChecklistTitle.trim()) return;
    await addChecklist({
      cardId: cardId as Id<"cards">,
      title: newChecklistTitle.trim(),
    });
    setNewChecklistTitle("");
  };

  // ===== COMMENTS =====
  const comments = useQuery(
    api.comments.getByCard as any,
    cardId ? { cardId: cardId as Id<"cards"> } : "skip"
  );
  const addComment = useMutation(api.comments.add);
  const editComment = useMutation(api.comments.edit);
  const deleteComment = useMutation(api.comments.remove);

  // file upload helpers
  const generateUploadUrl = useMutation(api.files.generateUploadUrl);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [newComment, setNewComment] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [editingId, setEditingId] = useState<Id<"comments"> | null>(null);
  const [editingText, setEditingText] = useState("");

  useEffect(() => {
    if (!open) {
      setSelectedFile(null);
      setLocalPreviewUrl(null);
      setNewComment("");
      setEditingId(null);
      setEditingText("");
    }
  }, [open]);

  // file select
  const handleFileSelect = (file?: File | null) => {
    if (!file) {
      setSelectedFile(null);
      setLocalPreviewUrl(null);
      return;
    }
    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setLocalPreviewUrl(url);
  };

  // send comment with attachment
  const sendComment = async () => {
    if (!cardId) return;
    if (!newComment.trim() && !selectedFile) return;

    let attachmentId: string | undefined;

    if (selectedFile) {
      setUploading(true);
      try {
        const res: any = await generateUploadUrl();
        const { uploadUrl, fileId } = res;

        console.log("[sendComment] Uploading file:", {
          fileName: selectedFile.name,
          fileType: selectedFile.type,
          fileId,
          uploadUrl: uploadUrl ? "✓" : "✗",
        });

        await fetch(uploadUrl, {
          method: "PUT",
          headers: {
            "Content-Type": selectedFile.type || "application/octet-stream",
          },
          body: selectedFile,
        });

        attachmentId = fileId;
        console.log("[sendComment] File uploaded successfully. attachmentId:", attachmentId);
      } catch (err) {
        console.error("[sendComment] Upload failed:", err);
      } finally {
        setUploading(false);
      }
    }

    console.log("[sendComment] Adding comment with:", {
      cardId,
      attachmentId,
      hasText: !!newComment.trim(),
    });

    await addComment({
      cardId: cardId as Id<"cards">,
      text: newComment.trim(),
      userId: userId || undefined,
      userName: user?.fullName || user?.firstName || "Guest",
      userImage: user?.imageUrl || undefined,
      attachmentId,
    });

    setNewComment("");
    setSelectedFile(null);
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setLocalPreviewUrl(null);
  };

  const saveEdit = async (id: Id<"comments">) => {
    await editComment({ id, text: editingText });
    setEditingId(null);
    setEditingText("");
  };

  if (!singleCard) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent>
          <div className="flex items-center justify-center py-10">
            <Loader2 className="animate-spin w-6 h-6" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Card</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* TITLE */}
          <div>
            <label className="text-sm font-medium">Title</label>
            <Input
              value={localTitle}
              onChange={(e) => setLocalTitle(e.target.value)}
              placeholder="Card title..."
            />
          </div>

          {/* DESCRIPTION */}
          <div>
            <label className="text-sm font-medium">Description</label>
            <Textarea
              value={localDescription}
              onChange={(e) => setLocalDescription(e.target.value)}
              rows={4}
              placeholder="Card details..."
            />
          </div>

          {/* LABELS */}
          {boardId && (
            <div>
              <label className="text-sm font-medium mb-2 block">Labels</label>
              <CardLabels cardId={cardId as Id<"cards">} boardId={boardId as Id<"boards">} />
            </div>
          )}

          {/* DUE DATE */}
          {boardId && (
            <div>
              <label className="text-sm font-medium mb-2 block">Due Date</label>
              <CardDueDate cardId={cardId as Id<"cards">} boardId={boardId as Id<"boards">} />
            </div>
          )}

          {/* ATTACHMENTS */}
          {boardId && (
            <div>
              <label className="text-sm font-medium mb-2 block">Attachments</label>
              <CardAttachments cardId={cardId as Id<"cards">} boardId={boardId as Id<"boards">} />
            </div>
          )}

          {/* COLOR */}
          <div>
            <label className="text-sm font-medium mb-2 block">Warna Kartu</label>
            <ColorPicker value={localColor} onChange={setLocalColor} />
          </div>

          {/* CHECKLIST */}
          <div className="pt-2">
            <label className="text-sm font-medium mb-2 block">Checklists</label>
            <div className="flex gap-2 mb-3">
              <Input
                placeholder="Tambah checklist..."
                value={newChecklistTitle}
                onChange={(e) => setNewChecklistTitle(e.target.value)}
              />
              <Button onClick={handleAddChecklist}>Add</Button>
            </div>

            <div className="space-y-4">
              {!checklists ? (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Loader2 className="animate-spin w-4 h-4" /> Loading...
                </div>
              ) : checklists.length === 0 ? (
                <p className="text-sm text-gray-500">Tidak ada checklist.</p>
              ) : (
                checklists.map((cl: any) => (
                  <ChecklistBlock key={cl._id} checklist={cl} />
                ))
              )}
            </div>
          </div>

          {/* COMMENTS */}
          <div className="pt-4">
            <label className="text-sm font-medium mb-2 block flex items-center gap-2">
              <MessageCircle className="w-4 h-4" /> Comments
            </label>

            {/* Composer */}
            <div className="flex gap-2 mb-3 items-start">
              <Input
                placeholder="Tulis komentar..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="flex-1"
              />

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
              />

              {/* <button
                title="Tambah lampiran"
                onClick={() => fileInputRef.current?.click()}
                className="p-2 rounded-md hover:bg-gray-100"
              >
                <Paperclip className="w-5 h-5" />
              </button> */}

              <Button onClick={sendComment} disabled={uploading}>
                {uploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>

            {/* Local preview */}
            {localPreviewUrl && (
              <div className="mb-3">
                <div className="flex items-center gap-2">
                  <div className="text-sm text-gray-600">Preview:</div>
                  <button
                    className="text-sm text-red-500"
                    onClick={() => handleFileSelect(null)}
                  >
                    Hapus
                  </button>
                </div>
                <div className="mt-2">
                  {selectedFile?.type.startsWith("image/") ? (
                    <img
                      src={localPreviewUrl}
                      className="max-h-36 rounded-md"
                      alt="preview"
                    />
                  ) : selectedFile?.type.startsWith("video/") ? (
                    <video
                      src={localPreviewUrl}
                      controls
                      className="max-h-36 rounded-md"
                    />
                  ) : (
                    <a
                      href={localPreviewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm underline"
                    >
                      Buka file
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Comment list */}
            <div className="space-y-3">
              {!comments ? (
                <div className="text-sm text-gray-500 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading comments...
                </div>
              ) : comments.length === 0 ? (
                <p className="text-sm text-gray-500">Belum ada komentar.</p>
              ) : (
                comments.map((c: any) => (
                  <div
                    key={c._id}
                    className="border rounded-md p-2 flex gap-3"
                  >
                    <div className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-300 text-sm font-bold flex-shrink-0 overflow-hidden">
                      {c.userImage ? (
                        <img src={c.userImage} alt={c.userName} className="w-full h-full object-cover" />
                      ) : (
                        <span>{c.userName?.[0]?.toUpperCase() ?? "G"}</span>
                      )}
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <div className="font-medium text-sm">{c.userName || c.userId || "Guest"}</div>
                        <div className="text-xs text-gray-500">
                          {timeAgo(c.createdAt)}
                        </div>
                        {c.editedAt && (
                          <div className="text-xs text-gray-400 ml-1">
                            (edited)
                          </div>
                        )}
                      </div>

                      {editingId === c._id ? (
                        <div className="flex gap-2 mt-1">
                          <Input
                            value={editingText}
                            onChange={(e) =>
                              setEditingText(e.target.value)
                            }
                          />
                          <Button size="icon" onClick={() => saveEdit(c._id)}>
                            <Check />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setEditingId(null)}
                          >
                            <X />
                          </Button>
                        </div>
                      ) : (
                        <div className="text-sm mt-1">{c.text}</div>
                      )}

                      {c.attachmentId && (
                        <CommentAttachment attachmentId={c.attachmentId} />
                      )}
                    </div>

                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => {
                          setEditingId(c._id);
                          setEditingText(c.text);
                        }}
                      >
                        <Pencil className="w-4 h-4 text-blue-500" />
                      </button>

                      <button
                        onClick={() =>
                          deleteComment({ id: c._id })
                        }
                        className="text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* ACTIONS */}
          <div className="flex justify-between pt-4">
            <Button variant="destructive" onClick={handleCardDelete}>
              Delete
            </Button>
            <Button onClick={handleSave}>Save</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  // Checklist block component
  function ChecklistBlock({ checklist }: { checklist: any }) {
    const items =
      useQuery(api.checklistItems.getByChecklist as any, {
        checklistId: checklist._id,
      }) || [];

    const [newItemText, setNewItemText] = useState("");

    const checkedCount = items.filter((i: any) => i.checked).length;
    const progressPercent =
      items.length === 0 ? 0 : (checkedCount / items.length) * 100;

    const handleAddItem = async () => {
      if (!newItemText.trim()) return;
      await addItem({ checklistId: checklist._id, text: newItemText });
      setNewItemText("");
    };

    return (
      <div className="border rounded p-3 space-y-2">
        <div className="flex justify-between items-center">
          <h4 className="font-medium">{checklist.title}</h4>
          <button onClick={() => deleteChecklist({ id: checklist._id })}>
            <Trash2 className="w-4 h-4 text-red-500" />
          </button>
        </div>

        <div className="h-2 bg-gray-200 rounded">
          <div
            className="h-2 bg-green-500 rounded"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="space-y-1 mt-2">
          {items.map((item: any) => (
            <div key={item._id} className="flex items-center gap-2">
              <Checkbox
                checked={item.checked}
                onCheckedChange={(v) =>
                  toggleItem({ id: item._id, checked: !!v })
                }
              />
              <input
                className={`flex-1 bg-transparent border-b focus:outline-none text-sm ${
                  item.checked
                    ? "line-through text-gray-500"
                    : ""
                }`}
                defaultValue={item.text}
                onBlur={(e) =>
                  updateItem({ id: item._id, text: e.target.value })
                }
              />
              <button onClick={() => deleteItem({ id: item._id })}>
                <Trash2 size={16} className="text-red-500" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex gap-2 mt-2">
          <Input
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            placeholder="Tambah item..."
            className="flex-1"
          />
          <Button onClick={handleAddItem}>
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  }
}
