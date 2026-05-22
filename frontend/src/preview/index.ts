import { getSupabase } from '@/lib/supabase';
import fs from 'fs';
import { getTemplateForBusinessType } from './templates';
import { deployToVercel } from './deployer';
import { getVariable } from '@/settings/settings-manager';
import type { Credentials } from '@/settings/settings-manager';

import type { Lead } from '@/types/lead';

/**
 * Read the score threshold from settings, falling back to 60.
 * Configurable via Settings → PREVIEW_SCORE_THRESHOLD.
 */
function getScoreThreshold(credentials?: Credentials): number {
  const raw = getVariable('PREVIEW_SCORE_THRESHOLD', credentials);
  const parsed = raw ? parseInt(raw, 10) : NaN;
  return Number.isFinite(parsed) ? parsed : 60;
}

function getCityFromAddress(address: string): string {
  const parts = address.split(',');
  return parts[parts.length - 1]?.trim() ?? address;
}

function fillTemplate(templateContent: string, lead: Lead): string {
  const city = getCityFromAddress(lead.address);
  // ✅ Enhancement 4.2: inject rating and reviews into the preview template
  const ratingDisplay = lead.rating > 0 ? `${lead.rating}★` : '';
  const reviewsDisplay = lead.reviews_count > 0 ? `${lead.reviews_count} reviews` : '';
  const socialProof = [ratingDisplay, reviewsDisplay].filter(Boolean).join(' · ');

  return templateContent
    .replace(/\{\{BUSINESS_NAME\}\}/g, lead.name)
    .replace(/\{\{BUSINESS_TYPE\}\}/g, lead.business_type ?? 'Business')
    .replace(/\{\{CITY\}\}/g, city)
    .replace(/\{\{PHONE\}\}/g, lead.phone)
    .replace(/\{\{RATING\}\}/g, ratingDisplay)
    .replace(/\{\{REVIEWS_COUNT\}\}/g, String(lead.reviews_count))
    .replace(/\{\{SOCIAL_PROOF\}\}/g, socialProof);
}

export async function fetchScoredLeads(credentials?: Credentials): Promise<Lead[]> {
  const threshold = getScoreThreshold(credentials);
  console.log(`Preview Agent: Using score threshold = ${threshold}`);

  const { data, error } = await getSupabase(credentials)
    .from('leads')
    .select('id, name, business_type, address, phone, score, status, rating, reviews_count')
    .eq('status', 'scored')
    .gte('score', threshold);

  if (error) {
    throw new Error(`Supabase fetch failed: ${error.message}`);
  }

  return (data ?? []) as Lead[];
}

export async function processLead(lead: Lead, credentials?: Credentials): Promise<'ready_to_send' | 'failed'> {
  try {
    const templatePath = getTemplateForBusinessType(lead.business_type);
    const templateContent = fs.readFileSync(templatePath, 'utf-8');
    const filledHtml = fillTemplate(templateContent, lead);

    // Deploy to Vercel and get the preview URL
    const previewUrl = await deployToVercel(filledHtml, lead.id, credentials);

    const { error } = await getSupabase(credentials)
      .from('leads')
      .update({
        html_template: filledHtml,
        preview_url: previewUrl,
        status: 'ready_to_send',
      })
      .eq('id', lead.id);

    if (error) {
      throw new Error(`Failed to update lead: ${error.message}`);
    }

    return 'ready_to_send';
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`Lead ${lead.id} (${lead.name}): ${message}`);
    return 'failed';
  }
}

export async function runPreview(credentials?: Credentials): Promise<{ ready: number; failed: number; total: number }> {
  const threshold = getScoreThreshold(credentials);
  console.log(`Preview Agent: Fetching scored leads (score >= ${threshold})...`);
  const leads = await fetchScoredLeads(credentials);
  console.log(`Fetched ${leads.length} high-scoring leads`);

  if (leads.length === 0) {
    console.log('No leads to process.');
    return { ready: 0, failed: 0, total: 0 };
  }

  let ready = 0;
  let failed = 0;

  for (const lead of leads) {
    const result = await processLead(lead, credentials);
    if (result === 'ready_to_send') {
      ready++;
      console.log(`  ✓ ${lead.name} — deployed to Vercel`);
    } else {
      failed++;
      console.log(`  ✗ ${lead.name} — failed`);
    }
  }

  console.log(`\nDone. Ready to send: ${ready}, Failed: ${failed}, Total: ${leads.length}`);
  return { ready, failed, total: leads.length };
}
