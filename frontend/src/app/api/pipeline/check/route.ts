import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

/**
 * POST /api/pipeline/check
 *
 * Checks if leads already exist for a given location + business type.
 * The frontend uses this to prompt the user before re-running a scrape.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { location: rawLocation, businessType: rawBusinessType, variables } = body;

    const location = rawLocation?.trim().toLowerCase();
    const businessType = rawBusinessType?.trim().toLowerCase();

    if (!location || !businessType) {
      return NextResponse.json({ error: 'Missing location or businessType' }, { status: 400 });
    }

    // ── Inject settings from client into process.env ────────────────────────
    if (variables && typeof variables === 'object') {
      Object.entries(variables).forEach(([key, value]) => {
        if (
          typeof value === 'string' &&
          /^[A-Z_][A-Z0-9_]*$/.test(key) &&
          !['__proto__', 'constructor', 'prototype'].includes(key)
        ) {
          Reflect.set(process.env, key, value);
        }
      });
    }

    const supabase = getSupabase(variables);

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
  } catch (error) {
    console.error('[Pipeline Check] Error:', error);
    return NextResponse.json(
      { error: 'Failed to check existing leads' },
      { status: 500 }
    );
  }
}
