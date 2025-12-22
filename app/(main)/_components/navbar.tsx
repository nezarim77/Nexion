"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAuthUser } from "@/hooks/useAuthUser";
import { InvitationInbox } from "@/components/modals/invitation-inbox";
import Image from "next/image";
import { Clock } from "lucide-react";

export interface NavbarProps {
  onToggleSidebar: () => void;
  showSearch?: boolean;
  isLoaded?: boolean;
  isSignedIn?: boolean;
}

export const Navbar = ({ onToggleSidebar }: NavbarProps) => {
  const router = useRouter();
  const [time, setTime] = useState<string>("");

  useEffect(() => {
    // Set initial time
    const updateTime = () => {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, "0");
      const minutes = String(now.getMinutes()).padStart(2, "0");
      const seconds = String(now.getSeconds()).padStart(2, "0");
      setTime(`${hours}:${minutes}:${seconds}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <nav
  className="
    fixed top-0 left-0
    w-screen
    h-12 md:h-14
    z-40
    flex items-center gap-3
    bg-background dark:bg-[#1F1F1F]
    px-4
    border-b border-gray-200 dark:border-gray-700
    overflow-x-hidden
  "
>


      {/* Hamburger Menu */}
      <button
        onClick={onToggleSidebar}
        className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700"
        aria-label="Open sidebar"
      >
        <span className="sr-only">Open sidebar</span>☰
      </button>

      {/* Logo and App Name */}
      <button
        onClick={() => router.push("/boards")}
        className="flex items-center gap-2 hover:opacity-80 transition-opacity"
      >
        <Image
          src="/N-dark.svg"
          alt="Nexion"
          width={24}
          height={24}
          className="w-6 h-6"
        />
        <span className="text-lg font-bold text-gray-900 dark:text-white">
          Nexion
        </span>
      </button>

      {/* Spacer */}
      <div className="ml-auto flex items-center gap-3">
        {/* Real-time Clock */}
        <div className="flex items-center gap-2 px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-800">
          <Clock size={16} className="text-gray-600 dark:text-gray-300" />
          <span className="text-sm font-mono text-gray-700 dark:text-gray-200">
            {time || "--:--:--"}
          </span>
        </div>

        {/* Mail/Invitation Inbox */}
        <InvitationInbox />
      </div>
    </nav>
  );
};
