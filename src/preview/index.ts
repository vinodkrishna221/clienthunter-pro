import { getSupabase } from '@/lib/supabase';
import fs from 'fs';
import { getTemplateForBusinessType } from './templates';
import { deployToVercel } from './deployer';

interface Lead {
  id: string;
  name: string;
  business_type: string | null;
  address: string;
  phone: string;
  score: number | null;
  status: string;
}

function getCityFromAddress(address: string): string {
  const parts = address.split(',');
  return parts[parts.length - 1]?.trim() ?? address;
}

function fillTemplate(templateContent: string, lead: Lead): string {
  const city = getCityFromAddress(lead.address);
  return templateContent
    .replace(/\{\{BUSINESS_NAME\}\}/g, lead.name)
    .replace(/\{\{BUSINESS_TYPE\}\}/g, lead.business_type ?? 'Business')
    .replace(/\{\{CITY\}\}/g, city)
    .replace(/\{\{PHONE\}\}/g, lead.phone);
}

export async function fetchScoredLeads(): Promise<Lead[]> {
  const { data, error } = await getSupabase()
    .from('leads')
    .select('id, name, business_type, address, phone, score, status')
    .eq('status', 'scored')
    .gte('score', 80);

  if (error) {
    throw new Error(`Supabase fetch failed: ${error.message}`);
  }

  return (data ?? []) as Lead[];
}

export async function processLead(lead: Lead): Promise<'ready_to_send' | 'failed'> {
  try {
    const templatePath = getTemplateForBusinessType(lead.business_type);
    const templateContent = fs.readFileSync(templatePath, 'utf-8');
    const filledHtml = fillTemplate(templateContent, lead);

    // Deploy to Vercel and get the preview URL
    const previewUrl = await deployToVercel(filledHtml, lead.id);

    const { error } = await getSupabase()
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

export async function runPreview(): Promise<{ ready: number; failed: number; total: number }> {
  console.log('Preview Agent: Fetching scored leads (score >= 80)...');
  const leads = await fetchScoredLeads();
  console.log(`Fetched ${leads.length} high-scoring leads`);

  if (leads.length === 0) {
    console.log('No leads to process.');
    return { ready: 0, failed: 0, total: 0 };
  }

  let ready = 0;
  let failed = 0;

  for (const lead of leads) {
    const result = await processLead(lead);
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
