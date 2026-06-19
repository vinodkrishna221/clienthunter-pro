import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// ─── Allowed metrics whitelist ────────────────────────────────────────────────
const ALLOWED_METRICS = new Set([
  'scrape_count',
  'pipeline_run_count',
  'call_count',
  'email_sent_count',
  'whatsapp_sent_count',
]);

// ─── Admin service client (server-only, never sent to browser) ────────────────
function getAdminServiceClient() {
  const url = process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL;
  const serviceKey = process.env.ADMIN_SUPABASE_SERVICE_KEY;

  if (!url || !serviceKey) {
    throw new Error('Missing NEXT_PUBLIC_ADMIN_SUPABASE_URL or ADMIN_SUPABASE_SERVICE_KEY env vars');
  }

  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function POST(request: NextRequest) {
  try {
    // ── Step 1: Parse and validate body ────────────────────────────────────────
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const { metric, increment = 1 } = body as { metric: string; increment?: number };

    if (!metric || !ALLOWED_METRICS.has(metric)) {
      return NextResponse.json(
        { error: `Invalid metric. Must be one of: ${[...ALLOWED_METRICS].join(', ')}` },
        { status: 400 },
      );
    }

    if (typeof increment !== 'number' || increment < 1 || increment > 10_000) {
      return NextResponse.json({ error: 'increment must be a number between 1 and 10000' }, { status: 400 });
    }

    // ── Step 2: Get the authenticated user from the user-facing Supabase ───────
    // The user is authenticated in the user-facing Supabase project (set in
    // Settings). We read their session from cookies via the SSR server client.
    // This is the FIX for the root cause: the old hook was calling getUser()
    // on the admin project where no session existed.
    const cookieStore = await cookies();

    // We need the user-facing URL + anon key. These come from the request headers
    // since they're stored in localStorage (client-side). The pipeline page sends
    // them as custom headers.
    const userSupabaseUrl = request.headers.get('x-supabase-url');
    const userSupabaseKey = request.headers.get('x-supabase-anon-key');

    let userId: string | null = null;

    if (userSupabaseUrl && userSupabaseKey) {
      try {
        const userClient = createServerClient(userSupabaseUrl, userSupabaseKey, {
          cookies: {
            getAll() {
              return cookieStore.getAll();
            },
            setAll() {
              // Read-only in API route context
            },
          },
        });
        const { data: { user } } = await userClient.auth.getUser();
        userId = user?.id ?? null;
      } catch {
        // Fall through to admin auth check
      }
    }

    // Fallback: check admin Supabase auth (for users who might be authenticated there)
    if (!userId) {
      try {
        const adminUrl = process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL!;
        const adminAnonKey = process.env.NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY!;
        if (adminUrl && adminAnonKey) {
          const adminAuthClient = createServerClient(adminUrl, adminAnonKey, {
            cookies: {
              getAll() {
                return cookieStore.getAll();
              },
              setAll() {},
            },
          });
          const { data: { user } } = await adminAuthClient.auth.getUser();
          userId = user?.id ?? null;
        }
      } catch {
        // Continue
      }
    }

    // Also accept userId directly in the body (for server-to-server calls)
    if (!userId && body.userId && typeof body.userId === 'string') {
      userId = body.userId;
    }

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized — no authenticated user found' }, { status: 401 });
    }

    // ── Step 3: Write to admin Supabase using service key (bypasses RLS) ───────
    const adminClient = getAdminServiceClient();
    const { error } = await adminClient.rpc('increment_usage', {
      p_user_id: userId,
      p_metric: metric,
      p_increment: increment,
    });

    if (error) {
      console.error('[api/usage] RPC error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, userId, metric, increment });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    console.error('[api/usage] Unhandled error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
