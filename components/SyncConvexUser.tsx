"use client";

import { useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

export default function SyncConvexUser() {
  const { isSignedIn, user } = useUser();
  const createUser = useMutation(api.users.createUserIfNotExists);
  const currentUser = useQuery(api.users.getCurrentUser, {});

  useEffect(() => {
    if (!isSignedIn || !user) return;

    const clerkId = user.id;
    const email = (user.primaryEmailAddress && user.primaryEmailAddress.emailAddress) || (user.emailAddresses && user.emailAddresses[0]?.emailAddress) || null;
    const name = user.fullName || user.firstName || null;
    const image = user.imageUrl || null;

    // Fire-and-forget: create or ensure user exists in Convex
    (async () => {
      try {
        await createUser({ clerkId, email, name, image });
        console.log("[SyncConvexUser] user synced to Convex");
      } catch (e) {
        console.error("[SyncConvexUser] failed to sync user:", e);
      }
    })();
  }, [isSignedIn, user]);

  return null;
}
