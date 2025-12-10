'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@clerk/nextjs';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Mail, Check, X, Bell } from 'lucide-react';

export const InvitationInbox = () => {
  const { user } = useUser();
  const [open, setOpen] = useState(false);

  const invitations = useQuery(
    api.collaborations.getPendingInvitations,
    user?.primaryEmailAddress?.emailAddress
      ? { email: user.primaryEmailAddress.emailAddress }
      : 'skip'
  ) || [];

  const acceptInvitationMutation = useMutation(
    api.collaborations.acceptInvitation
  );
  const rejectInvitationMutation = useMutation(
    api.collaborations.rejectInvitation
  );

  const handleAccept = async (invitationId: string) => {
    if (!user?.id || !user?.primaryEmailAddress?.emailAddress) return;

    try {
      await acceptInvitationMutation({
        invitationId: invitationId as any,
        userId: user.id,
        userEmail: user.primaryEmailAddress.emailAddress,
      });
      alert('Undangan diterima! Board telah ditambahkan.');
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    }
  };

  const handleReject = async (invitationId: string) => {
    try {
      await rejectInvitationMutation({
        invitationId: invitationId as any,
      });
      alert('Undangan ditolak');
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <div className="relative">
          <Button variant="ghost" size="icon">
            <Mail className="w-5 h-5" />
          </Button>
          {invitations && invitations.length > 0 && (
            <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full" />
          )}
        </div>
      </DialogTrigger>

      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Undangan Board ({invitations?.length || 0})
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 max-h-96 overflow-y-auto">
          {!invitations || invitations.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              Belum ada undangan
            </p>
          ) : (
            invitations.map((invitation: any) => (
              <div
                key={invitation._id}
                className="border rounded-lg p-4 space-y-3"
              >
                <div>
                  <h4 className="font-semibold">{invitation.boardTitle}</h4>
                  <p className="text-xs text-muted-foreground">
                    Dari: {invitation.fromUserEmail}
                  </p>
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => handleAccept(invitation._id)}
                  >
                    <Check className="w-4 h-4 mr-1" />
                    Terima
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => handleReject(invitation._id)}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Tolak
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
