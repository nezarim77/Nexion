"use client";

import { useScrollTop } from "@/hooks/use-scroll-top";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { Button } from "@/components/ui/button";
import Link from "next/link";

import { SignInButton, UserButton, useUser } from "@clerk/nextjs";

export const Navbar = () => {
  const scrolled = useScrollTop();
  const { user, isLoaded } = useUser(); // ⬅️ penting!

  return (
    <div
      className={cn(
        "z-50 bg-background dark:bg-[#1F1F1F] fixed top-0 flex items-center w-full p-3 transition",
        scrolled && "border-b shadow-sm"
      )}
    >
      <Logo />

      <div className="md:ml-auto md:justify-end justify-between w-full flex items-center gap-x-2">
        {/* Mencegah hydration error */}
        {!isLoaded ? (
          <div className="w-20 h-6" /> // placeholder sementara loading
        ) : user ? (
          // Jika sudah login
          <UserButton afterSignOutUrl="/" />
        ) : (
          // Jika belum login
          <SignInButton mode="modal">
            <Button variant="ghost" size="sm" className="font-semibold">
              Login
            </Button>
          </SignInButton>
        )}
      </div>
    </div>
  );
};
