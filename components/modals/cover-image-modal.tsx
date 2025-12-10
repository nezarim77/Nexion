"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
} from "@/components/ui/dialog";
import { useCoverImage } from "@/hooks/use-cover-image";
import { SingleImageDropzone } from "@/components/single-image-dropzone";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { useMutation } from "convex/react";
import { useParams } from "next/navigation";
import { Id } from "@/convex/_generated/dataModel";
import { useAuthUser } from "@/hooks/useAuthUser";

// 🔧 Helper konversi string ke Id<"boards">
function toBoardId(id: string): Id<"boards"> {
  return id as Id<"boards">;
}

export const CoverImageModal = () => {
  const params = useParams();
  const { userId } = useAuthUser();
  // 🔧 Ganti dari documents.update ke boards.update
  const update = useMutation(api.boards.update);
  const coverImage = useCoverImage();

  const [file, setFile] = useState<File>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Placeholder upload (sementara)
  const uploadFile = async (file: File): Promise<{ url: string }> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ url: reader.result as string });
      reader.readAsDataURL(file);
    });
  };

  const onClose = () => {
    setFile(undefined);
    setIsSubmitting(false);
    coverImage.onClose();
  };

  const onChange = async (file?: File) => {
    if (!file || !params.boardId) return; // 🔧 Ganti ke boardId

    setIsSubmitting(true);
    setFile(file);

    const res = await uploadFile(file);

    await update({
      id: toBoardId(params.boardId as string),
      coverImage: res.url,
      userId: userId || undefined,
    });

    onClose();
  };

  return (
    <Dialog open={coverImage.isOpen} onOpenChange={coverImage.onClose}>
      <DialogContent>
        <DialogHeader>
          <h2 className="text-center text-lg font-semibold">
            Gambar Sampul
          </h2>
        </DialogHeader>
        <SingleImageDropzone
          className="w-full outline-none"
          disabled={isSubmitting}
          value={file}
          onChange={onChange}
        />
      </DialogContent>
    </Dialog>
  );
};
