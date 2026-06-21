/**
 * whatsapp-chat.ts — WhatsApp Click-to-Chat utilities.
 *
 * Builds wa.me deep-links for manual WhatsApp outreach and handles
 * the Supabase status update when a user opens the chat.
 *
 * This replaces the automated Meta WhatsApp Cloud API flow with a
 * free, zero-risk Click-to-Chat approach.
 */

import { createClientSupabaseClient } from '@/lib/supabase/client';

// ── Phone normalisation (mirrors backend normalise_phone_e164) ────────────

/**
 * Strip a phone string to digits only, suitable for wa.me links.
 *
 * wa.me requires the phone number WITHOUT the leading '+'.
 * Rules:
 *   - 10 digits → assume India: 91 + digits
 *   - 12 digits starting with '91' → use as-is
 *   - >10 digits → use as-is (international best-effort)
 *   - anything else → return digits unchanged
 */
export function normalisePhoneForWaMe(raw: string): string {
  const digits = raw.replace(/\D/g, '');

  if (digits.length === 10) {
    return `91${digits}`; // Indian local
  }

  if (digits.length === 12 && digits.startsWith('91')) {
    return digits; // Indian with country code
  }

  if (digits.length > 10) {
    return digits; // International best-effort
  }

  return digits; // fallback
}

// ── Message builder ───────────────────────────────────────────────────────

/**
 * Build the plain-text message body for WhatsApp outreach.
 *
 * Format:
 *   {message}
 *
 *   View your website preview: {previewUrl}
 */
export function buildWhatsAppMessage(
  message: string | null,
  previewUrl?: string | null,
): string {
  const body = message || 'Hello! I have a proposal for your business.';
  const previewLine = previewUrl
    ? `\n\nView your website preview: ${previewUrl}`
    : '';
  return `${body}${previewLine}`;
}

// ── Link builder ──────────────────────────────────────────────────────────

/**
 * Build a wa.me Click-to-Chat URL.
 *
 * @param phone  Raw phone string from the lead.
 * @param message  AI-generated outreach message.
 * @param previewUrl  Optional deployed preview URL.
 * @returns  Full `https://wa.me/...?text=...` URL.
 */
export function buildWhatsAppLink(
  phone: string,
  message: string | null,
  previewUrl?: string | null,
): string {
  const digits = normalisePhoneForWaMe(phone);
  const text = buildWhatsAppMessage(message, previewUrl);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

// ── Send action (open tab + update Supabase) ──────────────────────────────

/**
 * Open a WhatsApp chat for a lead and mark it as sent in Supabase.
 *
 * This must be called from a direct user click handler so that
 * `window.open()` is not blocked by the browser's popup blocker.
 *
 * @param leadId     UUID of the lead row.
 * @param phone      Raw phone string.
 * @param message    AI-generated message (from lead.message).
 * @param previewUrl Optional preview URL (from lead.preview_url).
 * @returns          `true` if the tab opened and status was updated.
 */
export async function sendViaWhatsApp(
  leadId: string,
  phone: string,
  message: string | null,
  previewUrl?: string | null,
): Promise<boolean> {
  const url = buildWhatsAppLink(phone, message, previewUrl);

  // Open the wa.me link — must be in a synchronous user-gesture context
  const tab = window.open(url, '_blank');

  if (!tab) {
    // Popup was blocked
    return false;
  }

  // Mark lead as sent in Supabase
  try {
    const supabase = createClientSupabaseClient();
    await supabase
      .from('leads')
      .update({
        status: 'sent',
        sent_date: new Date().toISOString(),
      })
      .eq('id', leadId);
  } catch (err) {
    console.error('Failed to update lead status after WhatsApp send:', err);
    // Still return true since the tab opened successfully
  }

  return true;
}
