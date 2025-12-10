"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function SettingsPage() {
  const router = useRouter();

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold mb-4">Pengaturan</h1>

      <div className="space-y-4">
        <section className="p-4 border rounded-md">
          <h2 className="font-medium">Akun</h2>
          <p className="text-sm text-muted-foreground">Kelola preferensi akunmu.</p>
          <div className="mt-3 flex gap-2">
            <Button onClick={() => router.push('/profile')}>Edit Profil</Button>
          </div>
        </section>

        <section className="p-4 border rounded-md">
          <h2 className="font-medium">Tampilan</h2>
          <p className="text-sm text-muted-foreground">Atur preferensi tampilan aplikasi.</p>
          <div className="mt-3 flex gap-2">
            <Button onClick={() => alert('Tema: fitur demo')}>Ubah Tema</Button>
          </div>
        </section>

        <section className="p-4 border rounded-md">
          <h2 className="font-medium">Data & Sampah</h2>
          <p className="text-sm text-muted-foreground">Kelola sampah dan penghapusan data.</p>
          <div className="mt-3 flex gap-2">
            <Button onClick={() => router.push('/trash')}>Buka Sampah</Button>
          </div>
        </section>
      </div>
    </div>
  );
}
