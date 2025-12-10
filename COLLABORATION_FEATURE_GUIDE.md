# Fitur Kolaborasi Board - Dokumentasi

## Ringkasan
User sekarang bisa mengundang user lain untuk berkolaborasi pada board. Owner dapat menginvite collaborators via email, dan collaborators dapat menerima/menolak undangan dan berkolaborasi mengakses & mengedit board.

## Komponen yang Ditambahkan

### 1. Database Schema Updates (`convex/schema.ts`)
- **boardInvitations**: Tabel untuk menyimpan undangan (pending/accepted/rejected)
- **boardMembers**: Tabel untuk menyimpan anggota board dan role mereka

### 2. Convex Functions (`convex/collaborations.ts`)

#### Mutations (Write)
- **inviteUserToBoard(boardId, toEmail)**: Owner dapat mengundang user via email
- **acceptInvitation(invitationId, userId, userEmail)**: User menerima undangan
- **rejectInvitation(invitationId)**: User menolak undangan
- **removeCollaborator(boardId, memberId)**: Owner hapus collaborator
- **leaveBoard(boardId)**: Collaborator keluar dari board

#### Queries (Read)
- **getPendingInvitations(email)**: Dapatkan undangan pending untuk email user
- **getBoardCollaborators(boardId)**: Dapatkan list anggota board
- **canAccessBoard(boardId, userId)**: Cek apakah user bisa akses board
- **getUserBoards(userId)**: Dapatkan semua board yang dimiliki + dikerjakan user

### 3. Email Service (`convex/emails.ts`)
- **sendBoardInvitationEmail()**: Kirim email undangan (dev mode: console.log)
- **sendBoardInvitationNotification()**: Kirim notifikasi

### 4. UI Components

#### CollaborationModal (`components/modals/collaboration-modal.tsx`)
- Tampil di board page (header area)
- Owner bisa:
  - Undang user via email input
  - Lihat list collaborators
  - Hapus collaborators
- Collaborators bisa:
  - Lihat owner dan collaborators lain
  - Tombol "Keluar dari Board"

#### InvitationInbox (`components/modals/invitation-inbox.tsx`)
- Bell icon di navbar
- Menampilkan undangan pending
- User bisa terima/tolak undangan
- Red dot notification jika ada undangan baru

### 5. Integration
- **Board Page**: Tambah CollaborationModal di header
- **Navbar**: Tambah InvitationInbox (bell icon)

## Flow Penggunaan

### Scenario 1: Owner Mengundang Collaborator
1. Owner buka board → klik tombol "Kolaborasi"
2. Ketik email collaborator → klik "+"
3. Undangan terkirim (console.log di dev mode)
4. Collaborator melihat notifikasi di navbar (bell icon)
5. Collaborator buka inbox → klik "Terima"
6. Collaborator ditambahkan ke board

### Scenario 2: Collaborator Mengelola Akses
1. Collaborator bisa lihat board yang di-undang di board list
2. Collaborator buka board → lihat "Kolaborasi" modal
3. Collaborator bisa "Keluar dari Board" kapan saja
4. Owner bisa remove collaborator dari board

## Setup & Testing

### 1. Jalankan Convex Dev
```bash
npx convex dev
```

### 2. Verifikasi Schema & Functions Terbaca
Buka Convex dashboard → pastikan tabel dan functions muncul

### 3. Test Invitations
- Login sebagai User A (owner)
- Buka board
- Click "Kolaborasi" → Invite User B (email)
- Login sebagai User B
- Check navbar bell icon → accept invitation
- User B sekarang bisa lihat board di list

## Email Configuration (Opsional)

Saat ini email hanya di-log ke console. Untuk production, integrate dengan email service:

### Option 1: Resend (Recommended)
```bash
npm install resend
```

Update `convex/emails.ts`:
```typescript
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
// ... implement email sending
```

### Option 2: SendGrid, Mailgun, atau service lain
Follow dokumentasi masing-masing service.

## TODO

- [ ] Real email sending (integrate Resend/SendGrid)
- [ ] Membership roles (editor, viewer, etc)
- [ ] Board activity log
- [ ] Notification preferences
- [ ] Bulk invite multiple users
- [ ] Collaborator permissions management

## Notes

- Email normalization: semua email di-lowercase dan di-trim
- Owner tidak bisa dihapus dari board
- Collaborator tidak bisa keluar dengan tombol (hanya owner bisa remove)
- Invitation otomatis expired setelah rejected (user bisa re-invite)
