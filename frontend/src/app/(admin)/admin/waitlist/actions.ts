'use server';

import { getAdminSupabaseService } from '@/lib/admin-supabase-server';
import { revalidatePath } from 'next/cache';
import { sendAccessApprovedEmail, sendAccessRejectedEmail } from '@/lib/email';

export async function approveWaitlistSubmission(submissionId: string, email: string) {
  const supabase = getAdminSupabaseService();

  // 1. Generate invite link via Supabase Auth (prevents default email)
  const redirectToUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/login`;
  const { data: inviteData, error: inviteError } = await supabase.auth.admin.generateLink({
    type: 'invite',
    email,
    options: {
      redirectTo: redirectToUrl,
    },
  });

  if (inviteError) throw new Error(`Failed to invite: ${inviteError.message}`);

  // 2. Update submission status
  await supabase
    .from('waitlist_submissions')
    .update({
      status: 'approved',
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', submissionId);

  // 3. Get submission data for profile creation
  const { data: submission } = await supabase
    .from('waitlist_submissions')
    .select('*')
    .eq('id', submissionId)
    .single();

  // 4. Create user profile
  if (inviteData.user && submission) {
    await supabase.from('user_profiles').insert({
      user_id: inviteData.user.id,
      full_name: submission.full_name,
      email: submission.email,
      business_type: submission.business_type,
      location: submission.location,
      revenue_range: submission.revenue_range,
      waitlist_submission_id: submissionId,
      status: 'active',
    });

    // 5. Create initial usage record
    await supabase.from('user_usage').insert({
      user_id: inviteData.user.id,
    });
  }

  // 6. Log admin action
  const { data: sessionData } = await supabase.auth.getUser();
  await supabase.from('admin_actions_log').insert({
    admin_id: sessionData.user?.id || '00000000-0000-0000-0000-000000000000', // fallback if called by service role
    action: 'approve_user',
    target_user_id: inviteData.user?.id,
    target_email: email,
    metadata: { submission_id: submissionId },
  });

  // 7. Send approval email with custom invite link
  if (submission?.full_name) {
    try {
      const inviteUrl = inviteData.properties?.action_link;
      await sendAccessApprovedEmail(email, submission.full_name, inviteUrl);
    } catch (error) {
      console.error('Failed to send approval email', error);
    }
  }

  revalidatePath('/admin/waitlist');
  revalidatePath('/admin');
  
  return { success: true, userId: inviteData.user?.id };
}

export async function rejectWaitlistSubmission(
  submissionId: string,
  email: string,
  reason?: string
) {
  const supabase = getAdminSupabaseService();

  await supabase
    .from('waitlist_submissions')
    .update({
      status: 'rejected',
      rejection_reason: reason || null,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', submissionId);

  // Log admin action
  const { data: sessionData } = await supabase.auth.getUser();
  await supabase.from('admin_actions_log').insert({
    admin_id: sessionData.user?.id || '00000000-0000-0000-0000-000000000000',
    action: 'reject_user',
    target_email: email,
    metadata: { submission_id: submissionId, reason },
  });

  // Fetch submission to get name
  const { data: submission } = await supabase
    .from('waitlist_submissions')
    .select('full_name')
    .eq('id', submissionId)
    .single();

  // Send rejection email directly via Resend
  if (submission?.full_name) {
    try {
      await sendAccessRejectedEmail(email, submission.full_name);
    } catch (error) {
      console.error('Failed to send rejection email', error);
    }
  }

  revalidatePath('/admin/waitlist');
  revalidatePath('/admin');

  return { success: true };
}
