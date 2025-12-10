// app/(main)/_components/comment-attachment.tsx

"use client";

import React from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

export default function CommentAttachment({
  attachmentId,
}: {
  attachmentId?: string | null;
}) {
  console.log("[CommentAttachment] Render with attachmentId:", attachmentId);
  
  const fileUrl = useQuery(
    api.files.getFileUrl as any,
    attachmentId ? { attachmentId } : "skip"
  );

  console.log("[CommentAttachment] fileUrl query result:", {
    attachmentId,
    fileUrl: fileUrl ? (typeof fileUrl === 'string' ? (fileUrl.length > 50 ? 'URL (truncated)' : fileUrl) : fileUrl) : null,
  });

  if (!attachmentId) {
    console.log("[CommentAttachment] No attachmentId, returning null");
    return null;
  }

  if (!fileUrl) {
    console.log("[CommentAttachment] fileUrl is falsy, showing loading state");
    return (
      <div className="mt-2 text-xs text-gray-500">
        ⏳ Memproses lampiran...
      </div>
    );
  }

  const url: string = fileUrl as string;
  const ext =
    url.split("?")[0].split(".").pop()?.toLowerCase() || "";

  if (
    ["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(ext)
  ) {
    return (
      <div className="mt-2">
        <img
          src={url}
          alt="attachment"
          className="max-h-48 rounded-md object-contain"
        />
      </div>
    );
  }

  if (["mp4", "webm", "ogg"].includes(ext)) {
    return (
      <div className="mt-2">
        <video
          src={url}
          controls
          className="max-h-48 rounded-md w-full"
        />
      </div>
    );
  }

  if (ext === "pdf") {
    return (
      <div className="mt-2">
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="text-sm underline"
        >
          🔗 Buka PDF
        </a>
      </div>
    );
  }

  return (
    <div className="mt-2">
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="text-sm underline"
      >
        📎 Buka lampiran
      </a>
    </div>
  );
}
