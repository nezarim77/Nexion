"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Navigation from "./navigation";
import { Navbar } from "./navbar";
import { SearchCommand } from "@/components/search-command";

const MainClientLayout = ({ children }: { children: React.ReactNode }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const pathname = usePathname();

  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev);
  const closeSidebar = () => setIsSidebarOpen(false);

  const showSearch = pathname === "/boards";

  return (
    <div className="h-full flex dark:bg-[#1F1F1F] relative">
      {/* Sidebar */}
      <div
        className={`
          fixed top-0 left-0 h-full z-50 transition-transform duration-300
          ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}
          md:relative md:translate-x-0 md:static md:block md:w-64 md:flex-shrink-0
        `}
      >
        <Navigation onClose={closeSidebar} />
      </div>

      {/* Overlay */}
      {isSidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-40" onClick={closeSidebar} />
      )}

      {/* Konten utama */}
      <div className="flex-1 flex flex-col h-full">
        {/* Navbar */}
        <div className="sticky top-0 z-30">
          <Navbar onToggleSidebar={toggleSidebar} showSearch={showSearch} isLoaded={false} isSignedIn={false} />
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto">
          <SearchCommand />
          <main>{children}</main>
        </div>
      </div>
    </div>
  );
};

export default MainClientLayout;
