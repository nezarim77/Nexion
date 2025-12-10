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
import { api } from "@/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState, useEffect } from "react";
import { ColorPicker } from "@/components/ui/color-picker";
import { toast } from "sonner";
import type { Id } from "@/convex/_generated/dataModel";
import { useAuthUser } from "@/hooks/useAuthUser";

export default function ColumnDetailModal({
  column,
  open,
  onClose,
}: {
  column: any | null;
  open: boolean;
  onClose: () => void;
}) {
  const { userId } = useAuthUser();
  const updateColumn = useMutation(api.columns.rename);

  const [localTitle, setLocalTitle] = useState("");
  const [localDescription, setLocalDescription] = useState("");
  const [localColor, setLocalColor] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (column) {
      setLocalTitle(column.title || "");
      setLocalDescription(column.description || "");
      setLocalColor(column.color || "#FFFFFF");
    }
  }, [column]);

  const handleSave = async () => {
    if (!column) return;
    try {
      // First, try sending the full payload (title, description, color).
      // If the deployed Convex function still validates the old shape,
      // it will throw an ArgumentValidationError. In that case we retry
      // with the minimal payload (id + title + userId) to avoid blocking
      // the user.

      const fullPayload = {
        id: column._id as Id<"columns">,
        title: localTitle,
        description: localDescription || undefined,
        color: localColor || undefined,
        userId: userId || undefined,
      } as any;

      try {
        await updateColumn(fullPayload);
        toast.success("Kolom diperbarui");
        onClose();
        return;
      } catch (err: any) {
        const msg = String(err?.message || "").toLowerCase();
        // Detect validation errors mentioning extra fields
        if (msg.includes("argumentvalidationerror") || msg.includes("extra field") || msg.includes("contains extra field")) {
          // Retry with minimal payload compatible with older deployed validator
          try {
            await updateColumn({
              id: column._id as Id<"columns">,
              title: localTitle,
              userId: userId || undefined,
            });
            toast.success("Kolom diperbarui (fallback)");
            onClose();
            return;
          } catch (err2: any) {
            console.error("Fallback update failed", err2);
            toast.error(err2?.message || "Gagal memperbarui kolom");
            return;
          }
        }

        // Not a validation error we can recover from — rethrow to outer catch
        throw err;
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Gagal memperbarui kolom");
    }
  };

  if (!column) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Kolom</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Judul</label>
            <Input value={localTitle} onChange={(e) => setLocalTitle(e.target.value)} placeholder="Judul kolom..." />
          </div>

          <div>
            <label className="text-sm font-medium">Deskripsi</label>
            <Textarea value={localDescription} onChange={(e) => setLocalDescription(e.target.value)} rows={3} placeholder="Deskripsi singkat..." />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Warna Kolom</label>
            <ColorPicker value={localColor || "#FFFFFF"} onChange={setLocalColor} />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>Batal</Button>
            <Button onClick={handleSave} className="bg-blue-600 text-white">Simpan</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
