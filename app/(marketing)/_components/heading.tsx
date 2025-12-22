"use client";

import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { SignInButton } from "@clerk/nextjs";
import { useCurrentUser } from "@/app/hooks/useCurrentUser";

export const Heading = () => {
  const { isSignedIn } = useCurrentUser();

  return (
    <header className="w-full max-w-6xl mx-auto px-4 py-6 sm:py-10 -mt-10">
      <div className="bg-gradient-to-r from-blue-50 via-white to-indigo-50 dark:from-transparent dark:via-transparent dark:to-transparent rounded-2xl shadow-lg">
        <div className="p-8 md:p-12">
          <div className="flex flex-col lg:flex-row items-center gap-8">

            {/* LEFT — selalu ada */}
            <div className="flex-1 text-center lg:text-left">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-red-600 leading-tight">
                Dari Ide ke Aksi
              </h1>

              <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white leading-tight">
                Atur Semua dalam Satu Tempat
              </h2>

              <p className="mt-4 text-lg sm:text-xl text-gray-700 dark:text-gray-300 max-w-xl mx-auto lg:mx-0">
                Nexion adalah papan kerja sederhana dan kuat untuk tim dan individu.
              </p>

              <p className="mt-4 text-lg sm:text-xl text-gray-700 dark:text-gray-300 max-w-xl mx-auto lg:mx-0">
                Buat, atur, dan selesaikan tugas dengan visual yang jelas dan kolaborasi real-time.
              </p>

              <div className="mt-6 flex flex-col sm:flex-row items-center lg:items-start gap-3">
                {!isSignedIn ? (
                  <SignInButton mode="modal">
                    <Button className="px-6 py-2">
                      Login
                    </Button>
                  </SignInButton>
                ) : (
                  <Link href="/boards">
                    <Button className="px-6 py-2">
                      Mulai
                      <ArrowRight className="ml-2" />
                    </Button>
                  </Link>
                )}
              </div>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-lg mx-auto lg:mx-0">
                <div className="p-4 bg-white dark:bg-gray-900 rounded-lg shadow-sm border">
                  <h4 className="font-semibold">Kolaborasi</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Kerjakan bersama tim secara real-time.
                  </p>
                </div>

                <div className="p-4 bg-white dark:bg-gray-900 rounded-lg shadow-sm border">
                  <h4 className="font-semibold">Visual cepat</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Susun pekerjaan dengan drag & drop yang intuitif.
                  </p>
                </div>

                <div className="p-4 bg-white dark:bg-gray-900 rounded-lg shadow-sm border">
                  <h4 className="font-semibold">Kontrol penuh</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Atur akses, warna, dan template sesuai kebutuhan.
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT — HANYA DESKTOP */}
            <div className="hidden lg:flex flex-1 max-w-md w-full items-center justify-center">
              <img
                src="/peter_writing.png"
                alt="Hero illustration"
                className="w-11/12 object-contain"
              />
            </div>

          </div>
        </div>
      </div>
    </header>
  );
};
