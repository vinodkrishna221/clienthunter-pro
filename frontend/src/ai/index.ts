import { getSupabase } from '@/lib/supabase';
import type { Lead, ScoringInput } from './types';
import { AIError } from './types';
import { callOpenRouter } from './client';
import type { Credentials } from '@/settings/settings-manager';

function mapLeadToScoringInput(lead: Lead): ScoringInput {
  return {
    name: lead.name,
    businessType: lead.business_type,
    rating: lead.rating,
    reviewsCount: lead.reviews_count,
    hasWebsite: lead.website !== null && lead.website !== '',
    address: lead.address,
    // ── Enrichment signals ──────────────────────────────────────────
    hasEmail: !!(lead.email || (Array.isArray(lead.emails) && lead.emails.length > 0)),
    hasPhone: !!(lead.phone && lead.phone.trim().length > 0),
    hasInstagram: !!lead.instagram_url,
    hasFacebook: !!lead.facebook_url,
    // is_claimed=null means unknown → treat as claimed (conservative)
    isUnclaimed: lead.is_claimed === false,
    priceLevel: lead.price_level ?? null,
    category: lead.category ?? lead.business_type,
  };
}

/**
 * Fetches leads that have been scored programmatically and are ready for
 * AI message generation (status = 'scored').
 */
export async function fetchLeadsForScoring(credentials?: Credentials): Promise<Lead[]> {
  const { data, error } = await getSupabase(credentials)
    .from('leads')
    .select('*')
    .eq('status', 'scored')
    .or('message.is.null,message.eq.""'); // find leads with no message (NULL or empty string)

  if (error) {
    throw new AIError(`Supabase fetch failed: ${error.message}`, 'NETWORK');
  }

  return (data ?? []) as Lead[];
}

export function prioritizeLeads(leads: Lead[]): Lead[] {
  return [...leads].sort((a, b) => {
    // ✅ FIX 3.3: Leads WITHOUT a website rank first — they are our ideal prospects
    const aNoWebsite = a.website ? 0 : 1;
    const bNoWebsite = b.website ? 0 : 1;
    if (aNoWebsite !== bNoWebsite) return bNoWebsite - aNoWebsite;

    // Secondary: leads with a contactable email rank higher (can reach them directly)
    const aHasEmail = a.email ? 1 : 0;
    const bHasEmail = b.email ? 1 : 0;
    if (aHasEmail !== bHasEmail) return bHasEmail - aHasEmail;

    // Tertiary: sort by rating desc (more established businesses first)
    if (b.rating !== a.rating) return b.rating - a.rating;

    return b.reviews_count - a.reviews_count;
  });
}

export async function processLead(lead: Lead, credentials?: Credentials): Promise<'messaged' | 'failed'> {
  try {
    const input = mapLeadToScoringInput(lead);
    const result = await callOpenRouter(input, undefined, credentials);

    const { error: saveError } = await getSupabase(credentials)
      .from('leads')
      .update({
        message: result.message,
        // Keep status as 'scored' — preview stage will pick it up next
        processed_at: new Date().toISOString(),
      })
      .eq('id', lead.id);

    if (saveError) {
      throw new AIError(`Failed to save message: ${saveError.message}`, 'NETWORK');
    }

    return 'messaged';
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error(`Lead ${lead.id} (${lead.name}): ${errorMessage}`);

    await getSupabase(credentials)
      .from('leads')
      .update({ status: 'failed', processed_at: new Date().toISOString() })
      .eq('id', lead.id);

    return 'failed';
  }
}

export async function runAI(credentials?: Credentials): Promise<void> {
  console.log('AI Agent: Fetching leads for scoring...');
  const leads = await fetchLeadsForScoring(credentials);
  console.log(`Fetched ${leads.length} leads with status='new'`);

  if (leads.length === 0) {
    console.log('No leads to process.');
    return;
  }

  const prioritized = prioritizeLeads(leads);
  console.log(`Processing ${prioritized.length} leads...`);

  let scored = 0;
  let failed = 0;

  for (const lead of prioritized) {
    const result = await processLead(lead, credentials);
    if (result === 'messaged') {
      scored++;
      console.log(`  ✓ ${lead.name} — messaged`);
    } else {
      failed++;
      console.log(`  ✗ ${lead.name} — failed`);
    }
  }

  console.log(`\nDone. Scored: ${scored}, Failed: ${failed}, Total: ${leads.length}`);
}

if (require.main === module) {
  runAI().catch((err) => {
    console.error('AI Agent fatal error:', err);
    process.exit(1);
  });
}
