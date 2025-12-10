"use client";

import MainClientLayout from "@/app/(main)/_components/main-layout-client";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return <MainClientLayout>{children}</MainClientLayout>;
}
