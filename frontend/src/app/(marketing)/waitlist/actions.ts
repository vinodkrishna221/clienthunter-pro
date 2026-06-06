'use server';

import { sendWaitlistJoinedEmail } from '@/lib/email';

export async function notifyWaitlistJoined(email: string, fullName: string) {
  try {
    await sendWaitlistJoinedEmail(email, fullName);
  } catch (error) {
    console.error('Failed to notify waitlist joined', error);
  }
}
