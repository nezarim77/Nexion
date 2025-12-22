"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAuthUser } from "@/hooks/useAuthUser";
import { useBoardCache } from "@/app/providers/BoardCacheProvider";

import { Button } from "@/components/ui/button";
import { Plus, PlusCircle, X, Edit, Star, Layout, LayoutTemplate, ArrowUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import clsx from "clsx";
import { ColorPicker } from "@/components/ui/color-picker";
import { toast } from "sonner";
import { BoardTemplatesModal } from "@/components/modals/board-templates-modal";
import { BoardSearchFilter } from "@/components/search-filter-boards";
import { TrashConfirmModal } from "@/components/modals/trash-confirm-modal";

/* ============================================================
   IMAGE COMPRESSOR
============================================================ */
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

/* ============================================================
   MAIN PAGE
============================================================ */
export default function BoardsPage() {
  const router = useRouter();
  const { ready, isSignedIn, user, userId } = useAuthUser();

  // Query boards (owned + collaborated) hanya dijalankan jika user sudah login
  const boards = useQuery(
    api.collaborations.getUserBoards,
    !ready || !isSignedIn || !userId ? "skip" : { userId }
  ) || [];

  const { optimisticBoards, addBoard, clearOptimistic, getMergedBoards } = useBoardCache();

  const mergedBoards = getMergedBoards(boards);

  // debug log
  useEffect(() => {
    console.log("[boards page] userId:", userId, "boards from server:", boards.length, "optimistic:", optimisticBoards.length);
  }, [userId, boards.length, optimisticBoards.length]);

  // Handle scroll to top visibility
  useEffect(() => {
    const handleScroll = (e: Event) => {
      const target = e.target as HTMLElement;
      setShowScrollToTop(target.scrollTop > 300);
    };

    const scrollContainer = document.querySelector(".boards-container");
    if (scrollContainer) {
      scrollContainer.addEventListener("scroll", handleScroll);
      return () => scrollContainer.removeEventListener("scroll", handleScroll);
    }
  }, []);

  /* -------------------------
     MUTATIONS
  ------------------------- */
  const createBoardServer = useMutation(api.boards.createBoardServer);
  const updateBoard = useMutation(api.boards.update);
  const moveToTrash = useMutation(api.boards.moveToTrash);
  const togglePinBoard = useMutation(api.boards.togglePin);

  /* -------------------------
     STATE MODAL
  ------------------------- */
  const [showMobileActions, setShowMobileActions] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingBoard, setEditingBoard] = useState<any>(null);
  const [openTemplatesModal, setOpenTemplatesModal] = useState(false);
  const [showScrollToTop, setShowScrollToTop] = useState(false);
  const [openTrashConfirm, setOpenTrashConfirm] = useState(false);
  const [selectedBoardForTrash, setSelectedBoardForTrash] = useState<any>(null);

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"recent" | "name" | "oldest">("recent");

  const [newBoard, setNewBoard] = useState("");
  const [description, setDescription] = useState("");
  const [themeColor, setThemeColor] = useState("#3B82F6");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);

  // Compute filtered boards in parent component
  const filteredBoards = useMemo(() => {
    let result = mergedBoards;

    // Filter out deleted boards (isDeleted flag)
    result = result.filter((b: any) => !b.isDeleted);

    // Filter by search query
    if (searchQuery.trim()) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter((b: any) => {
        const titleMatch = b.title.toLowerCase().includes(lowerQuery);
        const descMatch = (b.description || "").toLowerCase().includes(lowerQuery);
        return titleMatch || descMatch;
      });
    }

    // Sort
    if (sortBy === "name") {
      result = [...result].sort((a: any, b: any) => a.title.localeCompare(b.title));
    } else if (sortBy === "oldest") {
      result = [...result].sort((a: any, b: any) => a.createdAt - b.createdAt);
    } else {
      result = [...result].sort((a: any, b: any) => b.createdAt - a.createdAt);
    }

    return result;
  }, [mergedBoards, searchQuery, sortBy]);

  const resetModal = () => {
    setNewBoard("");
    setDescription("");
    setThemeColor("#3B82F6");
    setImageUrl("");
    setImageFile(null);
    setIsModalOpen(false);
    setIsEditModalOpen(false);
    setEditingBoard(null);
  };

  const scrollToTop = () => {
    const scrollContainer = document.querySelector(".boards-container");
    if (scrollContainer) {
      scrollContainer.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  /* ============================================================
     CREATE BOARD
  ============================================================ */
  const handleCreate = async () => {
    if (!newBoard.trim()) return;
    if (!ready) return toast.error("Menunggu status login...");
    if (!isSignedIn) return toast.error("Gagal membuat board. Pastikan sudah login.");

    let finalImage = imageUrl;
    if (imageFile) finalImage = await compressImage(imageFile);

    try {
      const res = await createBoardServer({
        title: newBoard,
        description: description || undefined,
        color: themeColor || undefined,
        imageUrl: finalImage || undefined,
        userId: userId,
      });

      // Normalize returned id to a string. Convex returns Id string directly.
      const id = String(res || "");

      if (!id) {
        toast.error("Gagal mendapatkan ID board.");
        return;
      }

      // optimistic persist: add to provider cache so it shows up when navigating back
      const newBoardObj = {
        _id: id,
        title: newBoard,
        description: description || "",
        color: themeColor || "#3B82F6",
        imageUrl: finalImage || undefined,
        collaborators: [],
        createdAt: Date.now(),
      };
      addBoard(newBoardObj);

      resetModal();
      router.push(`/boards/${id}`);
    } catch (err: any) {
      toast.error(err?.message || "Gagal membuat board.");
    }
  };

  /* ============================================================
     DELETE BOARD
  ============================================================ */
  const handleDelete = async (board: any) => {
    setSelectedBoardForTrash(board);
    setOpenTrashConfirm(true);
  };

  const handleConfirmTrash = async () => {
    if (!selectedBoardForTrash) return;
    try {
      await moveToTrash({ id: selectedBoardForTrash._id, userId: userId || undefined } as any);
      clearOptimistic(String(selectedBoardForTrash._id));
      toast.success("Board dipindahkan ke sampah");
      setOpenTrashConfirm(false);
      setSelectedBoardForTrash(null);
    } catch (err: any) {
      toast.error(err?.message || "Gagal memindahkan board ke sampah");
      setOpenTrashConfirm(false);
    }
  };

  /* ============================================================
     EDIT BOARD
  ============================================================ */
  const handleEditClick = (board: any) => {
    setEditingBoard(board);
    setNewBoard(board.title);
    setDescription(board.description || "");
    setThemeColor(board.color || "#3B82F6");
    setImageUrl(board.imageUrl || "");
    setImageFile(null);
    setIsEditModalOpen(true);
  };

  const handleUpdate = async () => {
    if (!editingBoard) return;
    let finalImage = imageUrl;
    if (imageFile) finalImage = await compressImage(imageFile);

    try {
      await updateBoard({
        id: editingBoard._id,
        title: newBoard,
        description: description || undefined,
        color: themeColor || undefined,
        imageUrl: finalImage || undefined,
        userId: userId || undefined,
      });
      resetModal();
    } catch {
      toast.error("Gagal memperbarui board");
    }
  };

  /* ============================================================
     EMPTY STATE KAWAII
  ============================================================ */
  const renderEmptyState = () => {
    if (boards.length > 0) return null;

    return (
      <motion.div
        className="flex flex-col items-center justify-center text-center mt-12 sm:mt-20 w-full px-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <motion.img
          src="/klee.png"
          alt="welcome"
          className="w-48 h-48 sm:w-60 sm:h-60 object-contain mb-6"
          animate={{
            y: [0, -10, 0],
            rotate: [0, 2, 0, -2, 0],
          }}
          transition={{
            repeat: Infinity,
            duration: 4,
            ease: "easeInOut",
          }}
        />
        <h2 className="text-xl sm:text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-2">
          Belum ada board yang dibuat
        </h2>
        <p className="text-gray-600 dark:text-gray-300 max-w-sm mb-6">
          Mulailah membuat board pertamamu untuk mengatur tugas, project, atau ide-ide kamu.
          Klik tombol di bawah untuk membuat board baru.
        </p>
        <Button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 text-sm sm:text-base px-2 py-1 sm:px-3 sm:py-2"
        >
          <PlusCircle className="h-4 w-4" /> Buat Board
        </Button>
      </motion.div>
    );
  };

  /* ============================================================
     RENDER PAGE
  ============================================================ */
  if (!ready) return <div className="p-6">Loading user...</div>;
  if (!isSignedIn) return <div className="p-6">Silakan login untuk melihat boards</div>;

  return (
    <div className="boards-container flex-1 flex flex-col h-full overflow-y-auto p-4 sm:p-6 relative">
      {/* HEADER */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold text-gray-800 flex items-center gap-2">
          <Layout className="h-6 w-6 text-blue-600" /> Semua Board
        </h1>

        {/* ACTION BUTTONS */}
<div className="relative">

  {/* MOBILE: TOGGLE BUTTON */}
  <div className="sm:hidden">
    <Button
      size="sm"
      onClick={() => setShowMobileActions((v) => !v)}
      className="flex items-center gap-2 bg-blue-600 text-white"
    >
      <Plus className="w-4 h-4" />
      Buat Board
    </Button>
  </div>

  {/* MOBILE DROPDOWN */}
  <AnimatePresence>
    {showMobileActions && (
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        className="absolute right-0 mt-2 w-44 bg-white border rounded-xl shadow-lg p-2 z-50 sm:hidden"
      >
        <Button
          variant="ghost"
          className="w-full justify-start gap-2"
          onClick={() => {
            setOpenTemplatesModal(true);
            setShowMobileActions(false);
          }}
        >
          <LayoutTemplate className="w-4 h-4" />
          Template
        </Button>

        <Button
          variant="ghost"
          className="w-full justify-start gap-2"
          onClick={async () => {
            setShowMobileActions(false);
            try {
              const res = await createBoardServer({
                title: "Board Baru",
                description: "",
                color: "",
                imageUrl: "",
                userId: userId,
              });
              if (res) router.push(`/boards/${res}`);
            } catch {
              toast.error("Gagal membuat board");
            }
          }}
        >
          <Plus className="w-4 h-4" />
          Board Cepat
        </Button>

        <Button
          variant="ghost"
          className="w-full justify-start gap-2"
          onClick={() => {
            setIsModalOpen(true);
            setShowMobileActions(false);
          }}
        >
          <PlusCircle className="w-4 h-4" />
          Board Baru
        </Button>
      </motion.div>
    )}
  </AnimatePresence>

  {/* DESKTOP: NORMAL BUTTONS */}
  <div className="hidden sm:flex gap-2 flex-wrap">
    <Button
      onClick={() => setOpenTemplatesModal(true)}
      className="flex items-center gap-2 border border-gray-300"
    >
      <LayoutTemplate className="w-4 h-4" /> Template
    </Button>

    <Button
      onClick={async () => {
        try {
          const res = await createBoardServer({
            title: "Board Baru",
            description: "",
            color: "",
            imageUrl: "",
            userId: userId,
          });
          if (res) router.push(`/boards/${res}`);
        } catch {
          toast.error("Gagal membuat board");
        }
      }}
      className="flex items-center gap-2 bg-green-600 text-white"
    >
      <Plus className="w-4 h-4" /> Board Cepat
    </Button>

    <Button
      onClick={() => setIsModalOpen(true)}
      className="bg-blue-600 text-white flex items-center gap-2"
    >
      <PlusCircle className="h-4 w-4" /> Buat Board
    </Button>
  </div>

</div>

      </div>

      {/* SEARCH & FILTER */}
      {boards.length > 0 && (
        <BoardSearchFilter
          boards={mergedBoards}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          onSortChange={setSortBy}
        />
      )}

      {/* BOARD LIST atau EMPTY STATE */}
      {boards.length === 0 ? (
        renderEmptyState()
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(filteredBoards.length > 0 ? filteredBoards : mergedBoards).map((b: any) => {
            const isOwner = b.userId === userId;
            return (
              <motion.div
                key={b._id}
                whileHover={{ scale: 1.02 }}
                onClick={() => router.push(`/boards/${b._id}`)}
                className={clsx(
                  "relative border rounded-xl p-3 sm:p-4 shadow-sm hover:shadow-md cursor-pointer transition",
                  isOwner ? "bg-white" : "bg-gray-50 border-dashed"
                )}
              >
              {/* PIN */}
              <div className="absolute top-2 right-2">
                <Button
                  size="sm"
                  variant="ghost"
                  className="p-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePinBoard({ id: b._id, pinned: !b.pinned, userId: userId || undefined });
                  }}
                >
                  <Star className="w-5 h-5" fill={b.pinned ? "#FACC15" : "#9CA3AF"} />
                </Button>
              </div>

              {/* IMAGE */}
              {b.imageUrl ? (
                <img
                  src={b.imageUrl}
                  alt={b.title}
                  className="w-full h-28 sm:h-32 object-cover rounded-lg mb-3"
                />
              ) : (
                <div
                  className="w-full h-28 sm:h-32 rounded-lg mb-3"
                  style={{ backgroundColor: b.color || "#E5E7EB" }}
                />
              )}

              <h3 className="text-lg font-medium">{b.title}</h3>
              {!isOwner && (
                <div className="inline-flex items-center gap-2 ml-2 mt-1 text-xs text-gray-600">
                  <span className="px-2 py-0.5 rounded-full bg-white/60 border text-xs">Collaborator</span>
                </div>
              )}
              {b.description && (
                <p className="text-sm text-gray-600 line-clamp-2">{b.description}</p>
              )}

              <div className="flex flex-col sm:flex-row sm:justify-between mt-2 gap-2">
                {isOwner ? (
                  <>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditClick(b);
                      }}
                      className="w-full sm:w-auto text-sm"
                    >
                      <Edit className="w-4 h-4" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 w-full sm:w-auto text-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(b);
                      }}
                    >
                      Hapus
                    </Button>
                  </>
                ) : (
                  <div className="text-sm text-gray-500 italic">Board Kolaborasi</div>
                )}
              </div>
            </motion.div>
          );
          })}
        </div>
      )}

      {/* MODAL */}
      <AnimatePresence>
        {(isModalOpen || isEditModalOpen) && (
          <BoardModal
            title={isModalOpen ? "Buat Board Baru" : "Edit Board"}
            onClose={resetModal}
            onSubmit={isModalOpen ? handleCreate : handleUpdate}
            newBoard={newBoard}
            setNewBoard={setNewBoard}
            description={description}
            setDescription={setDescription}
            themeColor={themeColor}
            setThemeColor={setThemeColor}
            imageUrl={imageUrl}
            setImageUrl={setImageUrl}
            imageFile={imageFile}
            setImageFile={setImageFile}
          />
        )}
      </AnimatePresence>

      {/* TEMPLATES MODAL */}
      <BoardTemplatesModal
        open={openTemplatesModal}
        onOpenChange={setOpenTemplatesModal}
        userId={userId}
        onBoardCreated={() => {
          // Refresh page after creating from template to fetch new board
          router.refresh();
        }}
      />

      {/* TRASH CONFIRM MODAL */}
      <TrashConfirmModal
        open={openTrashConfirm}
        onOpenChange={setOpenTrashConfirm}
        boardTitle={selectedBoardForTrash?.title || ""}
        onConfirm={handleConfirmTrash}
      />

      {/* SCROLL TO TOP BUTTON */}
      <AnimatePresence>
        {showScrollToTop && (
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            onClick={scrollToTop}
            className="fixed bottom-8 right-8 bg-blue-600 hover:bg-blue-700 text-white rounded-full p-3 shadow-lg transition-all z-40"
            title="Scroll ke atas"
          >
            <ArrowUp className="w-5 h-5" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ============================================================
   MODAL COMPONENT
============================================================ */
function BoardModal(props: any) {
  const {
    title,
    onClose,
    onSubmit,
    newBoard,
    setNewBoard,
    description,
    setDescription,
    themeColor,
    setThemeColor,
    imageUrl,
    setImageUrl,
    imageFile,
    setImageFile,
  } = props;

  return (
    <motion.div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <motion.div className="bg-white rounded-xl shadow-xl p-4 sm:p-6 w-full max-w-md mx-4">
        <div className="flex justify-between mb-4">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <label className="block text-sm font-medium mb-1">Nama Board *</label>
        <input
          value={newBoard}
          onChange={(e) => setNewBoard(e.target.value)}
          className="w-full border rounded-md px-3 py-2 text-sm mb-3"
        />

        <label className="block text-sm font-medium mb-1">Deskripsi</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full border rounded-md px-3 py-2 text-sm mb-3"
        />

        <label className="block text-sm font-medium mb-1">Warna Tema</label>
        <div className="flex items-center gap-2 mb-3">
          {["#3B82F6", "#10B981", "#8B5CF6", "#F59E0B", "#EF4444"].map((c) => (
            <button
              key={c}
              onClick={() => setThemeColor(c)}
              className={clsx(
                "w-6 h-6 rounded-full border-2",
                themeColor === c ? "border-black" : "border-gray-300"
              )}
              style={{ background: c }}
            />
          ))}
          <ColorPicker value={themeColor} onChange={setThemeColor} />
        </div>

        <label className="block text-sm font-medium mb-1">Gambar (opsional)</label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setImageFile(e.target.files?.[0] || null)}
          className="text-sm mb-2"
        />
        <input
          placeholder="URL gambar..."
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          className="w-full border rounded-md px-3 py-2 text-sm mb-3"
        />

        {(imageFile || imageUrl) && (
          <button
            type="button"
            onClick={() => {
              setImageFile(null);
              setImageUrl("");
            }}
            className="text-sm text-red-600 mb-2"
          >
            Hapus Gambar
          </button>
        )}

        {imageFile && (
          <img
            src={URL.createObjectURL(imageFile)}
            className="w-full h-32 object-cover rounded-md mb-3"
          />
        )}
        {imageUrl && !imageFile && (
          <img src={imageUrl} className="w-full h-32 object-cover rounded-md mb-3" />
        )}

        <div className="flex justify-end gap-2 mt-4">
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button onClick={onSubmit} className="bg-blue-600 text-white">
            Simpan
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
