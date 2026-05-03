import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

/**
 * GET /api/pipeline/check?location=...&businessType=...
 *
 * Checks if leads already exist for a given location + business type.
 * The frontend uses this to prompt the user before re-running a scrape.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const location = searchParams.get('location')?.trim().toLowerCase();
  const businessType = searchParams.get('businessType')?.trim().toLowerCase();

  if (!location || !businessType) {
    return NextResponse.json({ error: 'Missing location or businessType' }, { status: 400 });
  }

  const supabase = getSupabase();

  // Count existing leads for this location + business type combination
  const { count, error } = await supabase
    .from('leads')
    .select('*', { count: 'exact', head: true })
    .ilike('address', `%${location}%`)
    .ilike('business_type', `%${businessType}%`);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const existingCount = count ?? 0;

  return NextResponse.json({
    exists: existingCount > 0,
    count: existingCount,
  });
}
