"use client";

import React, { useState, useRef } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { FileUp, File, Download, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useEdgeStore } from "@/lib/edgestore";

interface CardAttachmentsProps {
  cardId: Id<"cards">;
  boardId: Id<"boards">;
}

const FILE_SIZE_LIMIT = 25 * 1024 * 1024; // 25MB

export function CardAttachments({ cardId, boardId }: CardAttachmentsProps) {
  const attachments = useQuery(api.attachments.getCardAttachments, { cardId }) || [];
  const addAttachment = useMutation(api.attachments.addAttachmentToCard);
  const removeAttachment = useMutation(api.attachments.removeAttachment);

  const { edgestore } = useEdgeStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    if (file.size > FILE_SIZE_LIMIT) {
      toast.error("File terlalu besar (max 25MB)");
      return;
    }

    setUploading(true);
    try {
      // Upload to EdgeStore
      const res = await edgestore.publicFiles.upload({
        file,
        onProgressChange: (progress) => {
          console.log("Upload progress:", progress);
        },
      });

      // Save to Convex
      await addAttachment({
        cardId,
        boardId,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type || "application/octet-stream",
        storageId: res.url, // Store the URL
      });

      toast.success("File berhasil diupload");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error: any) {
      toast.error(error?.message || "Gagal mengupload file");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAttachment = async (attachmentId: Id<"cardAttachments">) => {
    try {
      await removeAttachment({ attachmentId });
      toast.success("File dihapus");
    } catch (error: any) {
      toast.error(error?.message || "Gagal menghapus file");
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith("image/")) return "🖼️";
    if (fileType.includes("pdf")) return "📄";
    if (fileType.includes("word") || fileType.includes("document"))
      return "📝";
    if (fileType.includes("sheet") || fileType.includes("spreadsheet"))
      return "📊";
    if (fileType.includes("video")) return "🎥";
    return "📎";
  };

  return (
    <div className="space-y-3">
      {/* Upload button */}
      <div>
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileSelect}
          disabled={uploading}
          className="hidden"
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="gap-2 w-full justify-center"
        >
          <FileUp className="w-4 h-4" />
          {uploading ? "Uploading..." : "Upload File"}
        </Button>
      </div>

      {/* Attachments list */}
      {(attachments as any[]).length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-600">
            Attachments ({attachments.length})
          </p>
          {(attachments as any[]).map((attachment) => (
            <div
              key={attachment._id}
              className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg text-sm"
            >
              <span className="text-lg">
                {getFileIcon(attachment.fileType)}
              </span>

              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-700 truncate">
                  {attachment.fileName}
                </p>
                <p className="text-xs text-gray-500">
                  {formatFileSize(attachment.fileSize)}
                </p>
              </div>

              <div className="flex gap-1">
                <a
                  href={attachment.storageId}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1 hover:bg-gray-200 rounded"
                  title="Download"
                >
                  <Download className="w-4 h-4 text-blue-600" />
                </a>

                <button
                  onClick={() => handleRemoveAttachment(attachment._id)}
                  className="p-1 hover:bg-gray-200 rounded"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4 text-red-600" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
