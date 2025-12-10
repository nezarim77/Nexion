"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ColorPicker } from "@/components/ui/color-picker";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useAuthUser } from "@/hooks/useAuthUser";

export default function CreateCardModal({
  open,
  onOpenChange,
  columnId,
  onCreated,
  initialTitle = "",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  columnId: string;
  onCreated?: (card: any) => void;
  initialTitle?: string;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [color, setColor] = useState("#FFFFFF");
  const { userId } = useAuthUser();

  const createCard = useMutation(api.cards.create);

  useEffect(() => {
    setTitle(initialTitle || "");
  }, [initialTitle, open]);

  const handleCreate = async () => {
    if (!title.trim()) return;

    try {
      const res = await createCard({
        columnId: columnId as Id<"columns">,
        title,
        color,
        position: Date.now(),
        userId: userId || undefined,
      });

      onCreated?.(res);

      onOpenChange(false);
      setTitle("");
      setColor("#FFFFFF");
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Buat Kartu Baru</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-2 items-center">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nama kartu..."
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleCreate();
                }
              }}
            />
            <ColorPicker value={color} onChange={setColor} />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>Batal</Button>
            <Button className="bg-black text-white hover:bg-neutral-800" onClick={handleCreate}>Simpan</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
