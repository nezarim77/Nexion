// app/(main)/_components/logo.tsx
"use client";

import Image from "next/image";
import Link from "next/link";

export const Logo = () => {
  return (
    <Link href="/" className="flex items-center gap-2">
      <Image src="/N-dark.svg" alt="Nexion" width={32} height={32} />
      <span className="font-bold text-lg text-gray-800 dark:text-white">
        Nexion
      </span>
    </Link>
  );
};
