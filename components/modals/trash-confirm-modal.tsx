"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TrashConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  boardTitle: string;
  onConfirm: () => Promise<void>;
  isLoading?: boolean;
}

export function TrashConfirmModal({
  open,
  onOpenChange,
  boardTitle,
  onConfirm,
  isLoading = false,
}: TrashConfirmModalProps) {
  const handleConfirm = async () => {
    await onConfirm();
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
            className="bg-white rounded-xl shadow-2xl w-full max-w-md"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", duration: 0.3 }}
          >
            {/* Content */}
            <div className="p-4 sm:p-6">
              <div className="flex items-center justify-center w-12 h-12 mx-auto bg-orange-100 rounded-full mb-4">
                <AlertCircle className="w-6 h-6 text-orange-600" />
              </div>

              <h2 className="text-xl font-bold text-center text-gray-900 mb-2">
                Pindahkan Board ke Sampah?
              </h2>

              <p className="text-sm text-gray-600 text-center mb-4">
                Board "<span className="font-semibold">{boardTitle}</span>" akan dipindahkan ke sampah. Anda dapat memulihkannya kapan saja dari menu sampah.
              </p>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-6">
                <p className="text-xs text-blue-800">
                  <span className="font-semibold">💡 Tip:</span> Board yang ada di sampah akan dihapus secara permanen setelah 30 hari.
                </p>
              </div>

              {/* Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 justify-end">
                <Button
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isLoading}
                  className="w-full sm:w-auto"
                >
                  Batal
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleConfirm}
                  disabled={isLoading}
                  className="flex items-center gap-2 w-full sm:w-auto"
                >
                  <Trash2 className="w-4 h-4" />
                  {isLoading ? "Memindahkan..." : "Pindahkan ke Sampah"}
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
