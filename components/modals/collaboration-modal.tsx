'use client';

import { useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { Id } from '@/convex/_generated/dataModel';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Users, Plus, Trash2, Mail } from 'lucide-react';

interface CollaborationModalProps {
  boardId: Id<'boards'>;
  boardTitle: string;
  isOwner: boolean;
}

export const CollaborationModal = ({
  boardId,
  boardTitle,
  isOwner,
}: CollaborationModalProps) => {
  const { user } = useUser();
  const [open, setOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const collaborators = useQuery(api.collaborations.getBoardCollaborators, {
    boardId,
  }) || [];

  const inviteUserMutation = useMutation(api.collaborations.inviteUserToBoard);
  const removeCollaboratorMutation = useMutation(
    api.collaborations.removeCollaborator
  );
  const leaveBoardMutation = useMutation(api.collaborations.leaveBoard);

  const handleInvite = async () => {
    if (!inviteEmail.trim()) {
      alert('Masukkan email');
      return;
    }

    // Require the user to be signed in before attempting to invite
    if (!user?.id) {
      alert('Silakan masuk untuk mengundang kolaborator');
      return;
    }

    setLoading(true);
    try {
      await inviteUserMutation({
        boardId,
        toEmail: inviteEmail,
      });
      setInviteEmail('');
      alert('Undangan terkirim!');
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (memberId: Id<'boardMembers'>) => {
    if (!confirm('Yakin ingin menghapus kolaborator ini?')) return;

    try {
      await removeCollaboratorMutation({
        boardId,
        memberId,
      });
      alert('Kolaborator dihapus');
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    }
  };

  const handleLeave = async () => {
    if (!confirm('Yakin ingin keluar dari board ini?')) return;

    try {
      await leaveBoardMutation({ boardId });
      alert('Anda telah keluar dari board');
      // Redirect atau refresh board list
      window.location.reload();
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    }
  };

  const currentUserMember = collaborators.find(
    (m: any) => m.userId === user?.id
  );
  const isCurrentUserOwner = isOwner;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
  <Users className="w-4 h-4" />
  <span className="hidden sm:inline">Kolaborasi</span>
</Button>

      </DialogTrigger>

      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Kelola Kolaborasi: {boardTitle}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Invite Section - Owner Only */}
          {isCurrentUserOwner && (
            <div className="border-b pb-4">
              <h3 className="font-semibold mb-3">Undang Kolaborator</h3>
              <div className="flex gap-2">
                <Input
                  placeholder="Email pengguna"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  type="email"
                  disabled={loading}
                />
                <Button
                  size="sm"
                  onClick={handleInvite}
                  disabled={loading}
                  className="px-3"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Collaborators List */}
          <div>
            <h3 className="font-semibold mb-3">
              Kolaborator ({collaborators.length})
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {collaborators.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Belum ada kolaborator
                </p>
              ) : (
                collaborators.map((collaborator: any) => (
                  <div
                    key={collaborator._id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3 flex-1">
                      <Avatar className="w-8 h-8">
                        <AvatarFallback>
                          {collaborator.userEmail?.[0].toUpperCase() || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {collaborator.userEmail}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {collaborator.role === 'owner' ? 'Owner' : 'Kolaborator'}
                        </p>
                      </div>
                    </div>

                    {/* Remove Button - Owner Only */}
                    {isCurrentUserOwner &&
                      collaborator.role !== 'owner' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemove(collaborator._id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Leave Board Button - Collaborator Only */}
          {!isCurrentUserOwner && currentUserMember && (
            <div className="border-t pt-4">
              <Button
                variant="destructive"
                className="w-full"
                onClick={handleLeave}
              >
                Keluar dari Board
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
