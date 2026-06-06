'use server';

import { getAdminSupabaseService } from '@/lib/admin-supabase-server';
import { revalidatePath } from 'next/cache';
import { sendAccessSuspendedEmail, sendAccessRestoredEmail } from '@/lib/email';

export async function suspendUser(userId: string, email: string, reason?: string) {
  const supabase = getAdminSupabaseService();

  await supabase
    .from('user_profiles')
    .update({
      status: 'suspended',
      suspended_reason: reason || null,
    })
    .eq('user_id', userId);

  const { data: sessionData } = await supabase.auth.getUser();
  await supabase.from('admin_actions_log').insert({
    admin_id: sessionData.user?.id || '00000000-0000-0000-0000-000000000000',
    action: 'suspend_user',
    target_user_id: userId,
    target_email: email,
    metadata: { reason },
  });

  // Fetch user profile to get name
  const { data: userProfile } = await supabase
    .from('user_profiles')
    .select('full_name')
    .eq('user_id', userId)
    .single();

  // Send suspension email directly via Resend
  if (userProfile?.full_name) {
    try {
      await sendAccessSuspendedEmail(email, userProfile.full_name);
    } catch (error) {
      console.error('Failed to send suspension email', error);
    }
  }

  revalidatePath('/admin/users');
  revalidatePath(`/admin/users/${userId}`);
  return { success: true };
}

export async function reactivateUser(userId: string) {
  const supabase = getAdminSupabaseService();

  await supabase
    .from('user_profiles')
    .update({
      status: 'active',
      suspended_reason: null,
    })
    .eq('user_id', userId);

  const { data: sessionData } = await supabase.auth.getUser();
  await supabase.from('admin_actions_log').insert({
    admin_id: sessionData.user?.id || '00000000-0000-0000-0000-000000000000',
    action: 'reactivate_user',
    target_user_id: userId,
  });

  // Fetch user profile to get email and name
  const { data: userProfile } = await supabase
    .from('user_profiles')
    .select('email, full_name')
    .eq('user_id', userId)
    .single();

  // Send restoration email
  if (userProfile?.email && userProfile?.full_name) {
    try {
      await sendAccessRestoredEmail(userProfile.email, userProfile.full_name);
    } catch (error) {
      console.error('Failed to send restoration email', error);
    }
  }

  revalidatePath('/admin/users');
  revalidatePath(`/admin/users/${userId}`);
  return { success: true };
}

export async function deleteUser(userId: string) {
  const supabase = getAdminSupabaseService();

  // 1. Delete from Supabase Auth
  const { error: authError } = await supabase.auth.admin.deleteUser(userId);
  if (authError) throw new Error(`Auth deletion failed: ${authError.message}`);

  // Profile and usage will cascade-delete due to foreign key ON DELETE CASCADE
  // 3. Log action
  const { data: sessionData } = await supabase.auth.getUser();
  await supabase.from('admin_actions_log').insert({
    admin_id: sessionData.user?.id || '00000000-0000-0000-0000-000000000000',
    action: 'delete_user',
    target_user_id: userId,
  });

  revalidatePath('/admin/users');
  return { success: true };
}
