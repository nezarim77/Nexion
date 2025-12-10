"use client";

import { useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

/**
 * Initialize board templates on first app load
 * Should be called once from ConvexClientProvider or main layout
 */
export function InitializeTemplates() {
  const initTemplates = useMutation(api.templates.initSystemTemplates);

  useEffect(() => {
    // Initialize templates once
    initTemplates().catch((err) => {
      console.log("[InitializeTemplates] Templates already initialized or error:", err);
    });
  }, [initTemplates]);

  return null; // Render nothing
}
