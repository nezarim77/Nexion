"use client";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

export default function ConvexProfilePage() {
  const user = useQuery(api.users.getCurrentUser, {});

  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold mb-4">Profil Nexion (Convex)</h1>
      <div className="prose">
        {user ? (
          <div>
            <p><strong>Clerk ID:</strong> {user.clerkId}</p>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Name:</strong> {user.name}</p>
            <p><strong>Updated At:</strong> {user.updatedAt ? new Date(user.updatedAt).toLocaleString() : '—'}</p>
          </div>
        ) : (
          <p>Tidak ada user Convex terhubung saat ini. Pastikan Anda sudah login.</p>
        )}
      </div>
    </main>
  );
}
