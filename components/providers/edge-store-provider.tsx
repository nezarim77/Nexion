"use client";

import { ReactNode } from "react";

// Hook dummy untuk menggantikan EdgeStore
export const useEdgeStore = () => ({
  edgestore: {
    publicFiles: {
      upload: async ({ file }: { file: File }) => {
        console.log("Simulasi upload file:", file.name);
        // Kembalikan URL sementara untuk preview
        return { url: URL.createObjectURL(file) };
      },
    },
  },
});

// Provider dummy
export const EdgeStoreProvider = ({ children }: { children: ReactNode }) => {
  return <>{children}</>;
};
