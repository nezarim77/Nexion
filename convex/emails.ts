import { action } from "./_generated/server";
import { v } from "convex/values";

// Email service menggunakan Resend (alternatif: SendGrid, Mailgun, atau Nodemailer)
// Untuk development, kita gunakan console.log
// Untuk production, integrate dengan Resend API atau service lain

export const sendBoardInvitationEmail = action({
  args: {
    toEmail: v.string(),
    fromUserEmail: v.string(),
    boardTitle: v.string(),
    boardId: v.string(),
    invitationLink: v.string(),
  },
  handler: async (ctx, args) => {
    // Dalam development, log ke console
    console.log("📧 Sending board invitation email:");
    console.log(`  To: ${args.toEmail}`);
    console.log(`  From: ${args.fromUserEmail}`);
    console.log(`  Board: ${args.boardTitle}`);
    console.log(`  Link: ${args.invitationLink}`);

    // TODO: Replace dengan email service implementation
    // Contoh menggunakan Resend:
    /*
    const resend = new Resend(process.env.RESEND_API_KEY);
    
    const result = await resend.emails.send({
      from: "noreply@kanban.app",
      to: args.toEmail,
      subject: `${args.fromUserEmail} mengundang Anda ke Board "${args.boardTitle}"`,
      html: `
        <h2>Board Collaboration Invitation</h2>
        <p>${args.fromUserEmail} mengundang Anda untuk berkolaborasi pada board <strong>${args.boardTitle}</strong></p>
        <p><a href="${args.invitationLink}">Terima Undangan</a></p>
      `,
    });

    if (result.error) {
      throw new Error(`Failed to send email: ${result.error.message}`);
    }

    return result;
    */

    // Development: just return success
    return { success: true, messageId: "dev-mode" };
  },
});

export const sendBoardInvitationNotification = action({
  args: {
    toEmail: v.string(),
    boardTitle: v.string(),
    senderName: v.string(),
  },
  handler: async (ctx, args) => {
    // Simple notification
    console.log(
      `✉️ Invitation to "${args.boardTitle}" sent to ${args.toEmail}`
    );
    return { sent: true };
  },
});
