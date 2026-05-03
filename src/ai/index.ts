import { getSupabase } from '@/lib/supabase';
import type { Lead, ScoringInput } from './types';
import { AIError } from './types';
import { callOpenRouter } from './client';

function mapLeadToScoringInput(lead: Lead): ScoringInput {
  return {
    name: lead.name,
    businessType: lead.business_type,
    rating: lead.rating,
    reviewsCount: lead.reviews_count,
    hasWebsite: lead.website !== null && lead.website !== '',
    address: lead.address,
    // ── Enrichment signals ────────────────────────────────────────────────────
    hasEmail: !!(lead.email || (Array.isArray(lead.emails) && lead.emails.length > 0)),
    hasInstagram: !!lead.instagram_url,
    hasFacebook: !!lead.facebook_url,
    // is_claimed=null means unknown → treat as claimed (conservative)
    isUnclaimed: lead.is_claimed === false,
    priceLevel: lead.price_level ?? null,
    category: lead.category ?? lead.business_type,
  };
}

export async function fetchLeadsForScoring(): Promise<Lead[]> {
  const { data, error } = await getSupabase()
    .from('leads')
    .select('*')
    .eq('status', 'new')
    .eq('permanently_closed', false);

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

export async function processLead(lead: Lead): Promise<'scored' | 'failed' | 'rejected'> {
  try {
    const { error: updateError } = await getSupabase()
      .from('leads')
      .update({ status: 'processing', processed_at: new Date().toISOString() })
      .eq('id', lead.id);

    if (updateError) {
      throw new AIError(`Failed to set processing status: ${updateError.message}`, 'NETWORK');
    }

    const input = mapLeadToScoringInput(lead);
    const result = await callOpenRouter(input);

    if (result.score < 60) {
      console.log(`Lead ${lead.id} (${lead.name}): Score ${result.score} < 60. Deleting lead to maintain quality.`);
      const { error: deleteError } = await getSupabase()
        .from('leads')
        .delete()
        .eq('id', lead.id);

      if (deleteError) {
        throw new AIError(`Failed to delete low-score lead: ${deleteError.message}`, 'NETWORK');
      }

      return 'rejected';
    }

    const { error: saveError } = await getSupabase()
      .from('leads')
      .update({
        score: result.score,
        message: result.message,
        status: 'scored',
        processed_at: new Date().toISOString(),
      })
      .eq('id', lead.id);

    if (saveError) {
      throw new AIError(`Failed to save scoring result: ${saveError.message}`, 'NETWORK');
    }

    return 'scored';
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error(`Lead ${lead.id} (${lead.name}): ${errorMessage}`);

    await getSupabase()
      .from('leads')
      .update({ status: 'failed', processed_at: new Date().toISOString() })
      .eq('id', lead.id);

    return 'failed';
  }
}

export async function runAI(): Promise<void> {
  console.log('AI Agent: Fetching leads for scoring...');
  const leads = await fetchLeadsForScoring();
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
    const result = await processLead(lead);
    if (result === 'scored') {
      scored++;
      console.log(`  ✓ ${lead.name} — scored`);
    } else if (result === 'rejected') {
      console.log(`  - ${lead.name} — rejected (low score)`);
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
