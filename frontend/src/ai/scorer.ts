import type { Lead } from '@/types/lead';
import { getSupabase } from '@/lib/supabase';
import type { Credentials } from '@/settings/settings-manager';
import { AIError } from './types';

const SCORE_THRESHOLD = 60;

/**
 * Calculates a lead's quality score (0–100) using only locally available
 * data fields — no AI API calls required.
 *
 * Scoring breakdown (max 100):
 *   +30  No website          — the primary opportunity signal
 *   +20  Contactable         — has email OR phone number
 *   +15  Established         — 50+ reviews on Google Maps
 *   +10  Good rating         — 4.0★ or above
 *   +10  Social presence     — has Instagram or Facebook (digitally active)
 *   +10  Unclaimed listing   — owner less digitally engaged, easier to pitch
 *   + 5  High price level    — $$$ or $$$$ (budget available)
 */
export function calculateLocalScore(lead: Lead): number {
  let score = 0;

  // ── +30: No website (core value proposition) ──────────────────────────────
  const hasWebsite = !!(lead.website && lead.website.trim().length > 0);
  if (!hasWebsite) score += 30;

  // ── +20: Contactable (email OR phone) ─────────────────────────────────────
  const hasEmail = !!(
    lead.email ||
    (Array.isArray(lead.emails) && lead.emails.length > 0)
  );
  const hasPhone = !!(lead.phone && lead.phone.trim().length > 0);
  if (hasEmail || hasPhone) score += 20;

  // ── +15: Established business (50+ reviews) ───────────────────────────────
  if (lead.reviews_count >= 50) score += 15;
  else if (lead.reviews_count >= 10) score += 7; // partial credit

  // ── +10: Good rating (4.0+) ───────────────────────────────────────────────
  if (lead.rating >= 4.0) score += 10;

  // ── +10: Social media presence (active but missing a website) ─────────────
  if (lead.instagram_url || lead.facebook_url) score += 10;

  // ── +10: Unclaimed Google listing (owner not digitally engaged) ───────────
  if (lead.is_claimed === false) score += 10;

  // ── +5: High price level (budget indicator) ───────────────────────────────
  if (lead.price_level === '$$$' || lead.price_level === '$$$$') score += 5;

  return Math.min(score, 100);
}

/**
 * Runs programmatic scoring on all leads with status='new'.
 *
 * - Leads scoring >= 60: status updated to 'scored', score saved.
 * - Leads scoring < 60: immediately deleted (no AI request wasted).
 *
 * Returns counts for logging.
 */
export async function runProgrammaticScoring(credentials?: Credentials): Promise<{
  scored: number;
  deleted: number;
  failed: number;
}> {
  const supabase = getSupabase(credentials);

  const { data: leads, error } = await supabase
    .from('leads')
    .select('*')
    .eq('status', 'new')
    .eq('permanently_closed', false);

  if (error) {
    throw new AIError(`Supabase fetch failed: ${error.message}`, 'NETWORK');
  }

  const allLeads = (leads ?? []) as Lead[];
  console.log(`[Scoring] Programmatic scoring ${allLeads.length} leads...`);

  let scored = 0;
  let deleted = 0;
  let failed = 0;

  for (const lead of allLeads) {
    try {
      const score = calculateLocalScore(lead);

      if (score < SCORE_THRESHOLD) {
        // Low quality — delete immediately, no AI request wasted
        const { error: deleteError } = await supabase
          .from('leads')
          .delete()
          .eq('id', lead.id);

        if (deleteError) {
          console.error(`[Scoring] Failed to delete lead ${lead.id}: ${deleteError.message}`);
          failed++;
        } else {
          console.log(`[Scoring] ✗ ${lead.name} — score ${score}, deleted`);
          deleted++;
        }
      } else {
        // High quality — save the score and mark as ready for AI message generation
        const { error: updateError } = await supabase
          .from('leads')
          .update({
            score,
            status: 'scored',
            processed_at: new Date().toISOString(),
          })
          .eq('id', lead.id);

        if (updateError) {
          console.error(`[Scoring] Failed to score lead ${lead.id}: ${updateError.message}`);
          failed++;
        } else {
          console.log(`[Scoring] ✓ ${lead.name} — score ${score}`);
          scored++;
        }
      }
    } catch (err) {
      console.error(`[Scoring] Error on lead ${lead.id}:`, err);
      failed++;
    }
  }

  console.log(`[Scoring] Done: ${scored} scored, ${deleted} deleted, ${failed} failed`);
  return { scored, deleted, failed };
}
