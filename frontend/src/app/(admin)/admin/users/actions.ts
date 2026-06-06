'use server';

import { getAdminSupabaseService } from '@/lib/admin-supabase-server';
import { revalidatePath } from 'next/cache';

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

  // Trigger suspension email Edge Function
  try {
    await supabase.functions.invoke('send-suspension-notice', {
      body: { email, reason },
    });
  } catch (error) {
    console.error('Failed to trigger suspension email edge function', error);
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
