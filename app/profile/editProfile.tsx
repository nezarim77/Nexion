"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/profilecard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

function BackToDashboard() {
  const router = useRouter();
  return (
    <Button
      onClick={() => router.push("/boards")}
      variant="outline"
      className="mb-4"
    >
      ← Kembali ke Dashboard
    </Button>
  );
}

export default function EditProfile() {
  // Dummy user
  const [user, setUser] = useState({
    name: "Ichsan Maulana",
    email: "ichsan@example.com",
    avatarUrl: "https://i.pinimg.com/474x/b5/a3/d8/b5a3d8291b1121ec3b3a4f8561deeb61.jpg",
    bio: "Saya suka manajemen tugas!",
  });

  const [editData, setEditData] = useState({ ...user });

  const handleSave = () => {
    // Untuk sekarang simpan di state
    setUser(editData);
    alert("Profile disimpan (dummy)!");
  };

  return (
    <div className="max-w-xl mx-auto p-6">
      {/* Back button */}
      <BackToDashboard />

      <Card className="rounded-2xl shadow-md">
        <CardHeader>
          <CardTitle>Edit Profile</CardTitle>
        </CardHeader>

        <CardContent className="mt-4 space-y-4">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <img
              src={editData.avatarUrl}
              alt="Avatar"
              className="w-16 h-16 rounded-full border"
            />
            <Input
              placeholder="Avatar URL"
              value={editData.avatarUrl}
              onChange={(e) =>
                setEditData({ ...editData, avatarUrl: e.target.value })
              }
            />
          </div>

          {/* Name */}
          <div>
            <label className="text-sm font-medium">Name</label>
            <Input
              placeholder="Your name"
              value={editData.name}
              onChange={(e) =>
                setEditData({ ...editData, name: e.target.value })
              }
            />
          </div>

          {/* Email */}
          <div>
            <label className="text-sm font-medium">Email</label>
            <Input
              placeholder="Email"
              value={editData.email}
              onChange={(e) =>
                setEditData({ ...editData, email: e.target.value })
              }
            />
          </div>

          {/* Bio */}
          <div>
            <label className="text-sm font-medium">Bio</label>
            <textarea
              rows={3}
              placeholder="Bio"
              value={editData.bio}
              onChange={(e) =>
                setEditData({ ...editData, bio: e.target.value })
              }
              className="w-full border rounded px-2 py-1 text-sm resize-none"
            />
          </div>

          <Button className="w-full" onClick={handleSave}>
            Save
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
