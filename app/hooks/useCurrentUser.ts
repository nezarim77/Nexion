"use client";

import { useUser } from "@clerk/nextjs";

export const useCurrentUser = () => {
  const { user, isSignedIn, isLoaded } = useUser();

  return {
    user,
    isSignedIn,
    isLoaded
  };
};
