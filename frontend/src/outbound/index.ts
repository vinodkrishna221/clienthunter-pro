import { getSupabase } from '@/lib/supabase';
import { getVariable } from '@/settings/settings-manager';
import type { Credentials } from '@/settings/settings-manager';
import type { Lead } from './types';
import { OutboundError } from './types';

function getMailgunApiKey(credentials?: Credentials): string | undefined {
  return getVariable('MAILGUN_API_KEY', credentials);
}

function getMailgunDomain(credentials?: Credentials): string | undefined {
  return getVariable('MAILGUN_DOMAIN', credentials);
}

function getWhatsAppToken(credentials?: Credentials): string | undefined {
  return getVariable('WHATSAPP_TOKEN', credentials);
}

function getWhatsAppPhoneId(credentials?: Credentials): string | undefined {
  return getVariable('WHATSAPP_PHONE_ID', credentials);
}

function getOutboundDelayMs(credentials?: Credentials): number {
  return parseInt(getVariable('OUTBOUND_DELAY_MS', credentials) ?? '30000', 10);
}

/**
 * Normalise a phone string to E.164 format required by the WhatsApp Cloud API.
 * Strips all non-digit characters, then:
 *   - 10-digit numbers → assumes India (+91)
 *   - 12-digit numbers starting with 91 → prefixes +
 *   - Everything else → best-effort prefix with +
 */
export function normalisePhoneE164(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.length > 10) return `+${digits}`;
  return raw; // return original if we can't normalise (will fail at API with a clear error)
}

export async function fetchReadyLeads(credentials?: Credentials): Promise<Lead[]> {
  const { data, error } = await getSupabase(credentials)
    .from('leads')
    .select('id, name, phone, email, message, preview_url, status, rating, reviews_count, address')
    .eq('status', 'ready_to_send');

  if (error) {
    throw new OutboundError(`Supabase fetch failed: ${error.message}`, 'NETWORK');
  }

  return (data ?? []) as Lead[];
}

function buildEmailContent(lead: Lead): string {
  const previewLink = lead.preview_url
    ? `\n\nView your website preview: ${lead.preview_url}`
    : '';
  // ✅ Enhancement 5.3: include business context so the email is always personalised
  const context = [
    lead.rating > 0 && `Rating: ${lead.rating}★`,
    lead.reviews_count > 0 && `${lead.reviews_count} reviews`,
    lead.address && `Location: ${lead.address}`,
  ]
    .filter(Boolean)
    .join(' · ');
  const contextLine = context ? `\n\n[${context}]` : '';

  return `${lead.message || 'No message generated.'}${contextLine}${previewLink}`;
}

function buildWhatsAppContent(lead: Lead): string {
  const previewLink = lead.preview_url
    ? `\n\nView your website preview: ${lead.preview_url}`
    : '';
  return `${lead.message || 'No message generated.'}${previewLink}`;
}

export async function sendEmail(lead: Lead, credentials?: Credentials): Promise<void> {
  const MAILGUN_API_KEY = getMailgunApiKey(credentials);
  const MAILGUN_DOMAIN = getMailgunDomain(credentials);

  if (!MAILGUN_API_KEY || !MAILGUN_DOMAIN) {
    throw new OutboundError('Mailgun credentials not configured. Please set them in Settings.', 'AUTH');
  }

  if (!lead.email) {
    throw new OutboundError('No email address available for lead', 'VALIDATION');
  }

  const formData = new FormData();
  formData.append('from', `ClientHunter <mailgun@${MAILGUN_DOMAIN}>`);
  formData.append('to', lead.email);
  formData.append('subject', `Website proposal for ${lead.name}`);
  formData.append('text', buildEmailContent(lead));

  const auth = Buffer.from(`api:${MAILGUN_API_KEY}`).toString('base64');

  const response = await fetch(
    `https://api.mailgun.net/v3/${MAILGUN_DOMAIN}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
      },
      body: formData,
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new OutboundError(
      `Mailgun API error (${response.status}): ${errorText}`,
      response.status === 401 || response.status === 403 ? 'AUTH' : 'NETWORK'
    );
  }
}

export async function sendWhatsApp(lead: Lead, credentials?: Credentials): Promise<void> {
  const WHATSAPP_TOKEN = getWhatsAppToken(credentials);
  const WHATSAPP_PHONE_ID = getWhatsAppPhoneId(credentials);

  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_ID) {
    throw new OutboundError('WhatsApp credentials not configured. Please set them in Settings.', 'AUTH');
  }

  if (!lead.phone) {
    throw new OutboundError('No phone number available for lead', 'VALIDATION');
  }

  // ✅ FIX 5.2: normalise to E.164 — WhatsApp API requires "+919876543210" format
  const e164Phone = normalisePhoneE164(lead.phone);

  const response = await fetch(
    `https://graph.facebook.com/v18.0/${WHATSAPP_PHONE_ID}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${WHATSAPP_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: e164Phone,
        type: 'text',
        text: {
          body: buildWhatsAppContent(lead),
        },
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new OutboundError(
      `WhatsApp API error (${response.status}): ${errorText}`,
      response.status === 401 || response.status === 403 ? 'AUTH' : 'NETWORK'
    );
  }
}

export async function processLead(lead: Lead, credentials?: Credentials): Promise<'sent' | 'failed'> {
  try {
    let sentViaEmail = false;

    if (lead.email) {
      try {
        await sendEmail(lead, credentials);
        sentViaEmail = true;
      } catch {
        console.log(`  Email failed for ${lead.name}, trying WhatsApp...`);
      }
    }

    if (!sentViaEmail) {
      await sendWhatsApp(lead, credentials);
    }

    const { error } = await getSupabase(credentials)
      .from('leads')
      .update({
        status: 'sent',
        sent_date: new Date().toISOString(),
      })
      .eq('id', lead.id);

    if (error) {
      throw new OutboundError(`Failed to update lead: ${error.message}`, 'NETWORK');
    }

    return 'sent';
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error(`Lead ${lead.id} (${lead.name}): ${errorMessage}`);

    await getSupabase(credentials)
      .from('leads')
      .update({ status: 'failed' })
      .eq('id', lead.id);

    return 'failed';
  }
}

export async function runOutbound(credentials?: Credentials): Promise<{ sent: number; failed: number }> {
  console.log('Outbound Agent: Fetching leads with status=ready_to_send...');
  const leads = await fetchReadyLeads(credentials);
  console.log(`Fetched ${leads.length} leads ready to send`);

  if (leads.length === 0) {
    console.log('No leads to process.');
    return { sent: 0, failed: 0 };
  }

  const OUTBOUND_DELAY_MS = getOutboundDelayMs(credentials);
  let sent = 0;
  let failed = 0;
  let index = 0;

  for (const lead of leads) {
    const result = await processLead(lead, credentials);

    if (result === 'sent') {
      sent++;
      console.log(`  ✓ ${lead.name} — sent`);
    } else {
      failed++;
      console.log(`  ✗ ${lead.name} — failed`);
    }

    index++;
    if (index < leads.length) {
      console.log(`  Waiting ${OUTBOUND_DELAY_MS}ms before next send...`);
      await new Promise((resolve) => setTimeout(resolve, OUTBOUND_DELAY_MS));
    }
  }

  console.log(`\nDone. Sent: ${sent}, Failed: ${failed}, Total: ${leads.length}`);
  return { sent, failed };
}
