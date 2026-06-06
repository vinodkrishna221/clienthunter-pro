import { resend } from './resend';
import { 
  WaitlistJoinedEmail, 
  AccessApprovedEmail, 
  AccessRejectedEmail, 
  AccessSuspendedEmail, 
  AccessRestoredEmail 
} from '@/components/emails/WaitlistEmails';

// Use environment variable, fallback to Resend's testing email (only sends to your own verified email)
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'ClientHunter Pro <onboarding@resend.dev>';

// Helper to handle the API call and errors consistently
async function sendEmail({ to, subject, react }: { to: string, subject: string, react: React.ReactElement }) {
  if (!resend) {
    console.warn('Resend API key missing. Email not sent:', subject);
    return { success: false, error: 'Resend API key missing' };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject,
      react,
    });

    if (error) {
      console.error(`Error sending email to ${to}:`, error);
      return { success: false, error };
    }

    return { success: true, data };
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
