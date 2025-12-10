# Kolaborasi Board - Setup Checklist

## ✅ Files Created/Modified

### Convex Backend
- [x] `convex/schema.ts` - Add boardInvitations & boardMembers tables
- [x] `convex/collaborations.ts` - All collaboration functions (invite, accept, remove, etc)
- [x] `convex/emails.ts` - Email service (dev mode ready)

### React Components
- [x] `components/modals/collaboration-modal.tsx` - Manage collaborators UI
- [x] `components/modals/invitation-inbox.tsx` - Invitation inbox with notifications
- [x] `app/(main)/(routes)/boards/[boardId]/page.tsx` - Integration with CollaborationModal
- [x] `app/(main)/_components/navbar.tsx` - Integration with InvitationInbox

### Documentation
- [x] `COLLABORATION_FEATURE_GUIDE.md` - Feature documentation

## 🚀 Quick Start

### 1. Regenerate Convex Types
```bash
npx convex dev
```
Wait for "Convex functions ready!" message. This regenerates `convex/_generated/api.d.ts` with new functions.

### 2. Start Next.js Dev
```bash
npm run dev
```

### 3. Test Flow
1. Sign in as User A
2. Create or open a board
3. Click "Kolaborasi" button in header
4. Enter email of User B → Click "+"
5. Sign out, sign in as User B
6. Check bell icon (📧) in navbar for pending invitation
7. Click invitation → Accept
8. User B now sees board in their board list

## 📋 Feature Checklist

- [x] Owner can invite collaborators by email
- [x] Invitations stored in database with status tracking
- [x] Users receive invitation notifications in navbar (bell icon)
- [x] Users can accept/reject invitations
- [x] Accepted collaborators added to board members
- [x] Collaborators can view board with owner
- [x] Collaborators can edit board (same permissions as owner)
- [x] Owner can remove collaborators
- [x] Collaborators can leave board
- [x] Board access controlled via canAccessBoard query
- [x] Email service placeholder (dev mode logs to console)

## 🔧 API Reference

### Invitations
```typescript
// Send invitation
await inviteUserToBoard({ 
  boardId: '...',
  toEmail: 'user@example.com'
})

// Get pending invitations for user
const invitations = await getPendingInvitations({ 
  email: 'user@example.com' 
})

// Accept invitation
await acceptInvitation({
  invitationId: '...',
  userId: '...',
  userEmail: '...'
})

// Reject invitation
await rejectInvitation({ 
  invitationId: '...' 
})
```

### Collaboration Management
```typescript
// Get board collaborators/members
const members = await getBoardCollaborators({ 
  boardId: '...' 
})

// Remove collaborator
await removeCollaborator({
  boardId: '...',
  memberId: '...'
})

// Leave board
await leaveBoard({ 
  boardId: '...' 
})

// Check access permission
const canAccess = await canAccessBoard({
  boardId: '...',
  userId: '...'
})

// Get all boards for user (owned + collaborated)
const boards = await getUserBoards({ 
  userId: '...' 
})
```

## 🐛 Troubleshooting

### Types not regenerated
- Run `npx convex dev` and wait for completion
- Reload browser (Ctrl+Shift+R)
- Check browser console for errors

### Invite button not working
- Verify board owner (check `board.userId === currentUserId`)
- Verify email format is valid
- Check Convex dashboard for any mutation errors

### Notifications not showing
- Check navbar bell icon is visible
- Verify user email matches invitation toEmail
- Try refreshing page

### Can't access invited board
- Make sure to accept invitation first
- Verify collaborator is in boardMembers table
- Check `canAccessBoard` query returns true

## 📝 Next Steps

1. **Real Email Service**: Replace console.log in `convex/emails.ts` with Resend/SendGrid
   - Sign up for [Resend](https://resend.com) (free tier available)
   - Add API key to `.env.local`
   - Update email function

2. **Permissions**: Add different roles (editor, viewer, commenter)
   - Update boardMembers schema with role field
   - Add role checks in functions
   - Update UI to show permissions

3. **Activity Log**: Track who did what on board
   - Create boardActivities table
   - Log invitations, joins, leaves
   - Display in board settings

4. **Email Preferences**: Let users control notifications
   - Add user preferences table
   - Check preferences before sending emails

## 💡 Tips

- All emails are normalized to lowercase for consistency
- Duplicate invitations are prevented (can only re-invite after reject)
- Self-invitations are blocked at function level
- Database indexes optimize common queries
