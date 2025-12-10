"use client";

import React, { useState, useRef } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { X, Copy, Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import clsx from "clsx";

interface BoardTemplatesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBoardCreated?: () => void;
  userId?: string;
}

const TEMPLATE_ICONS = {
  "Kanban Board": "📊",
  "Sprint Planning": "⚡",
  "To-Do List": "✅",
  "Bug Tracking": "🐛",
  "Content Calendar": "📅",
};

async function compressImage(file: File, maxWidth = 800, quality = 0.6): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d")!;
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function BoardTemplatesModal({
  open,
  onOpenChange,
  onBoardCreated,
  userId,
}: BoardTemplatesModalProps) {
  const templates = useQuery(api.templates.getPublicTemplates) || [];
  const createBoardFromTemplate = useMutation(api.templates.createBoardFromTemplate);
  const [selectedTemplate, setSelectedTemplate] = useState<any | null>(null);
  const [newBoardTitle, setNewBoardTitle] = useState("");
  const [newBoardDescription, setNewBoardDescription] = useState("");
  const [themeColor, setThemeColor] = useState("#3B82F6");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    if (!file) return;

    try {
      const compressed = await compressImage(file);
      setImageUrl(compressed);
      setImageFile(file);
    } catch (error) {
      toast.error("Gagal memproses gambar");
    }
  };

  const handleCreateFromTemplate = async () => {
    if (!selectedTemplate || !newBoardTitle.trim()) {
      toast.error("Silakan isi judul board");
      return;
    }

    setLoading(true);
    try {
      await createBoardFromTemplate({
        templateId: selectedTemplate._id,
        title: newBoardTitle.trim(),
        description: newBoardDescription.trim() || undefined,
        color: themeColor,
        imageUrl: imageUrl || undefined,
        userId: userId || "",
      });
      toast.success("Board berhasil dibuat dari template");
      setSelectedTemplate(null);
      setNewBoardTitle("");
      setNewBoardDescription("");
      setThemeColor("#3B82F6");
      setImageUrl("");
      setImageFile(null);
      onOpenChange(false);
      onBoardCreated?.();
    } catch (error: any) {
      toast.error(error?.message || "Gagal membuat board dari template");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
          >
            {/* Header */}
            <div className="sticky top-0 bg-white border-b p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold">Pilih Template Board</h2>
              <button
                onClick={() => onOpenChange(false)}
                className="p-1 rounded-lg hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {selectedTemplate ? (
                // Template detail & create form
                <div className="space-y-4">
                  <div className="flex items-center gap-3 mb-6">
                    <button
                      onClick={() => setSelectedTemplate(null)}
                      className="text-blue-600 hover:underline"
                    >
                      ← Kembali ke daftar
                    </button>
                  </div>

                  <div>
                    <h3 className="text-xl font-semibold mb-2">
                      {TEMPLATE_ICONS[selectedTemplate.name as keyof typeof TEMPLATE_ICONS] || "📋"}{" "}
                      {selectedTemplate.name}
                    </h3>
                    <p className="text-gray-600 mb-4">{selectedTemplate.description}</p>
                  </div>

                  {/* Columns preview */}
                  <div>
                    <h4 className="font-semibold text-sm text-gray-700 mb-3">Struktur Kolom:</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {selectedTemplate.columns.map((col: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3 rounded border"
                          style={{
                            borderColor: col.color || "#e5e7eb",
                            backgroundColor: col.color ? `${col.color}10` : "#f9fafb",
                          }}
                        >
                          <p className="font-medium text-sm">{col.title}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Board customization form */}
                  <div className="mt-6 space-y-4 p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-semibold text-gray-700 mb-4">Konfigurasi Board Baru:</h4>

                    {/* Board title input */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Nama Board:
                      </label>
                      <input
                        type="text"
                        value={newBoardTitle}
                        onChange={(e) => setNewBoardTitle(e.target.value)}
                        placeholder="Masukkan nama board..."
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    {/* Description input */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Deskripsi (Opsional):
                      </label>
                      <textarea
                        value={newBoardDescription}
                        onChange={(e) => setNewBoardDescription(e.target.value)}
                        placeholder="Masukkan deskripsi board..."
                        className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                        rows={3}
                      />
                    </div>

                    {/* Color picker */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Warna Tema:
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={themeColor}
                          onChange={(e) => setThemeColor(e.target.value)}
                          className="w-12 h-10 border rounded-lg cursor-pointer"
                        />
                        <div
                          className="flex-1 border rounded-lg px-3 py-2 bg-white flex items-center text-sm text-gray-600"
                          style={{ borderColor: themeColor }}
                        >
                          {themeColor}
                        </div>
                      </div>
                    </div>

                    {/* Image upload */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Gambar Board (Opsional):
                      </label>
                      <div className="flex gap-3 items-center">
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3 py-2 border rounded-lg hover:bg-gray-100 flex items-center gap-2 text-sm"
                        >
                          <Upload className="w-4 h-4" /> Pilih Gambar
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleImageSelect}
                          className="hidden"
                        />
                        {imageFile && (
                          <span className="text-sm text-green-600">✓ {imageFile.name}</span>
                        )}
                      </div>
                      {imageUrl && (
                        <div className="mt-2 relative w-full h-32 rounded-lg overflow-hidden border">
                          <img
                            src={imageUrl}
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-3 justify-end">
                    <Button
                      variant="outline"
                      onClick={() => setSelectedTemplate(null)}
                    >
                      Batal
                    </Button>
                    <Button
                      onClick={handleCreateFromTemplate}
                      disabled={loading || !newBoardTitle.trim()}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      {loading ? "Membuat..." : "Buat Board"}
                    </Button>
                  </div>
                </div>
              ) : (
                // Templates grid
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {templates.map((template: any) => (
                    <motion.div
                      key={template._id}
                      whileHover={{ y: -4 }}
                      className="p-4 border rounded-lg hover:shadow-lg transition-shadow cursor-pointer"
                      onClick={() => setSelectedTemplate(template)}
                    >
                      <div className="text-3xl mb-3">
                        {TEMPLATE_ICONS[template.name as keyof typeof TEMPLATE_ICONS] || "📋"}
                      </div>
                      <h3 className="font-semibold mb-2">{template.name}</h3>
                      <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                        {template.description}
                      </p>
                      <div className="text-xs text-gray-500">
                        {template.columns.length} kolom
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
