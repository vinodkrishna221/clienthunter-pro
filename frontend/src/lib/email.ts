import nodemailer from 'nodemailer';
import { render } from '@react-email/render';
import { 
  WaitlistJoinedEmail, 
  AccessApprovedEmail, 
  AccessRejectedEmail, 
  AccessSuspendedEmail, 
  AccessRestoredEmail 
} from '@/components/emails/WaitlistEmails';

const GMAIL_USER = process.env.GMAIL_USER;
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD;

// Helper to handle the API call and errors consistently
async function sendEmail({ to, subject, react }: { to: string, subject: string, react: React.ReactElement }) {
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
    console.warn('Gmail credentials missing. Email not sent:', subject);
    return { success: false, error: 'Gmail credentials missing' };
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: GMAIL_USER,
        pass: GMAIL_APP_PASSWORD,
      },
    });

    const html = await render(react);

    const info = await transporter.sendMail({
      from: `"ClientHunter Pro" <${GMAIL_USER}>`,
      to,
      subject,
      html,
    });

    return { success: true, data: info };
  } catch (error) {
    console.error(`Exception sending email to ${to}:`, error);
    return { success: false, error };
  }
}

// 1. Waitlist Joined
export async function sendWaitlistJoinedEmail(to: string, userName: string) {
  return sendEmail({
    to,
    subject: "You're on the waitlist!",
    react: WaitlistJoinedEmail({ userName }),
  });
}

// 2. Access Approved
export async function sendAccessApprovedEmail(to: string, userName: string, inviteUrl?: string) {
  const loginUrl = inviteUrl || `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/login`;
  return sendEmail({
    to,
    subject: "Welcome aboard! Your access is approved.",
    react: AccessApprovedEmail({ userName, loginUrl }),
  });
}

// 3. Access Rejected
export async function sendAccessRejectedEmail(to: string, userName: string) {
  return sendEmail({
    to,
    subject: "Update regarding your waitlist application",
    react: AccessRejectedEmail({ userName }),
  });
}

// 4. Access Suspended
export async function sendAccessSuspendedEmail(to: string, userName: string) {
  return sendEmail({
    to,
    subject: "Action Required: Account Suspended",
    react: AccessSuspendedEmail({ userName }),
  });
}

// 5. Access Restored
export async function sendAccessRestoredEmail(to: string, userName: string) {
  const loginUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/login`;
  return sendEmail({
    to,
    subject: "Your account access has been restored",
    react: AccessRestoredEmail({ userName, loginUrl }),
  });
}
