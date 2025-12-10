// app/hooks/useAuthUser.ts
"use client";

import { useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";

export const useAuthUser = () => {
  const { isLoaded, isSignedIn, user } = useUser();
  const [ready, setReady] = useState(false);
  const [cachedUserId, setCachedUserId] = useState<string | undefined>(undefined);

  useEffect(() => {
    // If Clerk finished loading, mark ready
    if (isLoaded) {
      setReady(true);
      return;
    }

    // Otherwise check for a Convex-provided userId cached in localStorage
    try {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("_convex_userId");
        if (stored) {
          setCachedUserId(stored);
          setReady(true);
        }
      }
    } catch (e) {
      // ignore
    }
  }, [isLoaded]);

  return {
    ready,
    isLoaded,
    isSignedIn,
    user,
    userId: user?.id ?? cachedUserId,
  };
};
