# ClientHunter Pro — Waitlist & Admin System Plan

> **Version**: 1.0 · **Last Updated**: 2026-06-05
> **Scope**: Waitlist page, admin panel, auth system, usage tracking
> **Tech**: Next.js 15 (App Router), Supabase (PostgreSQL + Auth), TypeScript 5.8, Tailwind CSS v4, shadcn/ui, pnpm 9

---

## Architecture Overview

```mermaid
graph TB
    subgraph "Frontend (Next.js 15)"
        LP["Landing Page<br/>(marketing)"]
        WL["Waitlist Page<br/>/waitlist"]
        AP["Admin Panel<br/>(admin)/*"]
        DB["Dashboard<br/>(dashboard)/*"]
    end

    subgraph "Admin Supabase (Central Authority)"
        AS_Auth["Supabase Auth<br/>(users + admin)"]
        AS_DB["PostgreSQL<br/>waitlist_submissions<br/>user_profiles<br/>user_usage<br/>admin_actions_log"]
        AS_Email["Email Templates<br/>(confirmation, invite,<br/>rejection, suspension)"]
        AS_Edge["Edge Functions<br/>(custom emails)"]
    end

    subgraph "User's OWN Supabase (BYOK)"
        US_DB["PostgreSQL<br/>leads, pipeline_runs,<br/>call_logs, campaigns,<br/>templates, settings"]
    end

    LP -->|"CTA: Get Early Access"| WL
    WL -->|"INSERT (no auth)"| AS_DB
    WL -->|"Auto-send confirmation"| AS_Email
    AP -->|"Auth login"| AS_Auth
    AP -->|"CRUD operations"| AS_DB
    AP -->|"inviteUserByEmail()"| AS_Auth
    AP -->|"Custom emails"| AS_Edge
    DB -->|"Session check"| AS_Auth
    DB -->|"Status check"| AS_DB
    DB -->|"Usage reporting"| AS_DB
    DB -->|"BYOK credentials<br/>(localStorage)"| US_DB
```

### Two Supabase Projects

| Concern | Admin Supabase (NEW) | User's BYOK Supabase (Existing) |
|---------|---------------------|-------------------------------|
| **Purpose** | Central authority, auth, user management | User's app data |
| **Auth** | Supabase Auth (users + admin) | N/A (no auth needed — BYOK key = access) |
| **Tables** | `waitlist_submissions`, `user_profiles`, `user_usage`, `admin_actions_log` | `leads`, `pipeline_runs`, `call_logs`, `campaigns`, `templates`, `settings`, etc. |
| **Credentials** | Environment variables (`.env.local`) | `localStorage` via `settings-manager.ts` |
| **Who writes** | Frontend (waitlist form, usage reporting), Admin (management actions) | Frontend (pipeline ops, voice ops) |
| **RLS** | Yes — strict policies per table | Minimal (BYOK anon key = full access to own project) |

---

## User Journey (Visual Flow)

```mermaid
sequenceDiagram
    actor User
    participant LP as Landing Page (/)
    participant WL as Waitlist (/waitlist)
    participant AdminDB as Admin Supabase
    participant AdminEmail as Supabase Email
    actor Admin
    participant AdminPanel as Admin Panel (/admin)
    participant Dashboard as Dashboard (/dashboard)
    participant UserDB as User's BYOK Supabase

    User->>LP: Visits landing page
    LP->>WL: Clicks "Get Early Access" on PricingScene
    User->>WL: Fills 8-field questionnaire
    WL->>AdminDB: INSERT into waitlist_submissions
    AdminDB->>AdminEmail: Trigger confirmation email
    AdminEmail->>User: "Thanks! We're reviewing your application"
    WL->>User: Shows success animation + confirmation message

    Note over Admin,AdminPanel: Admin reviews submissions

    Admin->>AdminPanel: Logs into /admin/login
    AdminPanel->>AdminDB: Loads pending submissions
    Admin->>AdminPanel: Clicks "Approve" on submission

    alt Approved
        AdminPanel->>AdminDB: inviteUserByEmail() via Supabase Auth
        AdminDB->>AdminEmail: Sends invite email with magic link
        AdminEmail->>User: "You're in! Click to set your password"
        User->>AdminDB: Clicks magic link → sets password → account created
        AdminPanel->>AdminDB: UPDATE waitlist_submissions SET status = 'approved'
        AdminPanel->>AdminDB: INSERT into user_profiles
    else Rejected
        AdminPanel->>AdminDB: UPDATE waitlist_submissions SET status = 'rejected'
        AdminPanel->>AdminDB: Trigger rejection email via Edge Function
        AdminEmail->>User: "Unfortunately we can't approve your application at this time"
    end

    Note over User,Dashboard: Approved user accesses dashboard

    User->>Dashboard: Navigates to /dashboard
    Dashboard->>AdminDB: Check auth session (Admin Supabase)
    Dashboard->>AdminDB: Check user_profiles.status
    alt Active
        Dashboard->>Dashboard: Load BYOK credentials from localStorage
        alt BYOK configured
            Dashboard->>UserDB: All pipeline/voice operations
            Dashboard->>AdminDB: Report usage (background, non-blocking)
        else BYOK not configured
            Dashboard->>Dashboard: Redirect to /settings
        end
    else Suspended
        Dashboard->>Dashboard: Redirect to /suspended
    end
```

---

## Phase 1 — Waitlist + Auth Foundation

### 1.1 Admin Supabase Setup

#### Step 1: Create New Supabase Project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard)
2. Click "New Project"
3. Name: `clienthunter-admin`
4. Region: Choose closest to your users
5. Generate a strong database password (save it)
6. Wait for project to provision

#### Step 2: Collect Credentials

From the Admin Supabase Dashboard → Project Settings → API:
- **Project URL** → `NEXT_PUBLIC_ADMIN_SUPABASE_URL`
- **anon public key** → `NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY`
- **service_role secret key** → `ADMIN_SUPABASE_SERVICE_KEY` (⚠️ never expose client-side)

#### Step 3: Database Schema

Run the following SQL in the Admin Supabase Dashboard → SQL Editor:

```sql
-- ═══════════════════════════════════════════════════════════
-- ClientHunter Pro — Admin Supabase Schema
-- Run once in Admin Supabase Dashboard → SQL Editor
-- Safe to re-run (IF NOT EXISTS / OR REPLACE everywhere)
-- ═══════════════════════════════════════════════════════════

-- ── 1. WAITLIST SUBMISSIONS ───────────────────────────────
-- Stores all waitlist form submissions before admin review.
-- No auth required to INSERT (public-facing form).

CREATE TABLE IF NOT EXISTS public.waitlist_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Contact info
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,

    -- Questionnaire answers
    business_type TEXT NOT NULL
        CHECK (business_type IN (
            'web_design', 'digital_marketing', 'seo_agency',
            'social_media', 'content_creation', 'other'
        )),
    location TEXT NOT NULL,
    revenue_range TEXT NOT NULL
        CHECK (revenue_range IN (
            '0-1k', '1k-5k', '5k-10k', '10k-25k', '25k+'
        )),
    client_acquisition_methods TEXT[] NOT NULL DEFAULT '{}',
    biggest_pain_point TEXT NOT NULL
        CHECK (char_length(biggest_pain_point) <= 200),
    referral_source TEXT NOT NULL
        CHECK (referral_source IN (
            'twitter_x', 'linkedin', 'youtube',
            'friend_colleague', 'google_search', 'other'
        )),

    -- Admin-managed status
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    rejection_reason TEXT,
    reviewed_by UUID REFERENCES auth.users(id),
    reviewed_at TIMESTAMPTZ,

    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Unique constraint: one submission per email
CREATE UNIQUE INDEX IF NOT EXISTS idx_waitlist_email
    ON public.waitlist_submissions (email);

-- Fast lookups by status for admin panel
CREATE INDEX IF NOT EXISTS idx_waitlist_status
    ON public.waitlist_submissions (status);

-- Sort by newest first
CREATE INDEX IF NOT EXISTS idx_waitlist_created
    ON public.waitlist_submissions (created_at DESC);

-- Search by business type
CREATE INDEX IF NOT EXISTS idx_waitlist_business_type
    ON public.waitlist_submissions (business_type);

-- Auto-update timestamp trigger
CREATE OR REPLACE FUNCTION update_waitlist_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_waitlist_updated_at ON public.waitlist_submissions;
CREATE TRIGGER trg_waitlist_updated_at
    BEFORE UPDATE ON public.waitlist_submissions
    FOR EACH ROW
    EXECUTE FUNCTION update_waitlist_updated_at();


-- ── 2. USER PROFILES ──────────────────────────────────────
-- Extended profile data for approved users.
-- Linked to auth.users via user_id (1:1).
-- Created when admin approves a waitlist submission.

CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,

    -- From waitlist submission
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    business_type TEXT NOT NULL,
    location TEXT,
    revenue_range TEXT,

    -- Account status
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'suspended', 'deleted')),
    suspended_reason TEXT,

    -- Link back to original waitlist submission
    waitlist_submission_id UUID REFERENCES public.waitlist_submissions(id),

    -- BYOK tracking (we don't store keys — just whether configured)
    byok_configured BOOLEAN NOT NULL DEFAULT false,

    -- Timestamps
    approved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_status
    ON public.user_profiles (status);

CREATE INDEX IF NOT EXISTS idx_user_profiles_email
    ON public.user_profiles (email);

CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id
    ON public.user_profiles (user_id);

-- Auto-update timestamp trigger
CREATE OR REPLACE FUNCTION update_user_profiles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER trg_user_profiles_updated_at
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_user_profiles_updated_at();


-- ── 3. USER USAGE ─────────────────────────────────────────
-- Per-user usage metrics for billing/limits.
-- Updated via background reporting from the frontend.

CREATE TABLE IF NOT EXISTS public.user_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,

    -- Counters
    scrape_count INTEGER NOT NULL DEFAULT 0,
    pipeline_run_count INTEGER NOT NULL DEFAULT 0,
    call_count INTEGER NOT NULL DEFAULT 0,
    email_sent_count INTEGER NOT NULL DEFAULT 0,
    whatsapp_sent_count INTEGER NOT NULL DEFAULT 0,

    -- Activity tracking
    last_active_at TIMESTAMPTZ,

    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_usage_user_id
    ON public.user_usage (user_id);

CREATE INDEX IF NOT EXISTS idx_user_usage_last_active
    ON public.user_usage (last_active_at DESC);

-- Auto-update timestamp trigger
CREATE OR REPLACE FUNCTION update_user_usage_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_user_usage_updated_at ON public.user_usage;
CREATE TRIGGER trg_user_usage_updated_at
    BEFORE UPDATE ON public.user_usage
    FOR EACH ROW
    EXECUTE FUNCTION update_user_usage_updated_at();


-- ── 4. ADMIN ACTIONS LOG ──────────────────────────────────
-- Audit trail for all admin actions.
-- Immutable — no UPDATE or DELETE allowed for non-service roles.

CREATE TABLE IF NOT EXISTS public.admin_actions_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_id UUID NOT NULL REFERENCES auth.users(id),
    action TEXT NOT NULL
        CHECK (action IN (
            'approve_user', 'reject_user',
            'suspend_user', 'reactivate_user', 'delete_user',
            'update_user', 'view_user'
        )),
    target_user_id UUID,           -- The user the action was performed on
    target_email TEXT,              -- For waitlist actions (user may not exist yet)
    metadata JSONB DEFAULT '{}',   -- Additional context (rejection reason, etc.)
    ip_address TEXT,               -- For audit purposes
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_actions_admin_id
    ON public.admin_actions_log (admin_id);

CREATE INDEX IF NOT EXISTS idx_admin_actions_target_user
    ON public.admin_actions_log (target_user_id);

CREATE INDEX IF NOT EXISTS idx_admin_actions_action
    ON public.admin_actions_log (action);

CREATE INDEX IF NOT EXISTS idx_admin_actions_created
    ON public.admin_actions_log (created_at DESC);


-- ═══════════════════════════════════════════════════════════
-- ROW LEVEL SECURITY POLICIES
-- ═══════════════════════════════════════════════════════════

-- ── Enable RLS on all tables ──────────────────────────────

ALTER TABLE public.waitlist_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_actions_log ENABLE ROW LEVEL SECURITY;


-- ── WAITLIST SUBMISSIONS RLS ──────────────────────────────

-- Anyone can INSERT (public waitlist form, no auth required)
DROP POLICY IF EXISTS "waitlist_public_insert" ON public.waitlist_submissions;
CREATE POLICY "waitlist_public_insert"
    ON public.waitlist_submissions
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

-- Only authenticated admin can SELECT
DROP POLICY IF EXISTS "waitlist_admin_select" ON public.waitlist_submissions;
CREATE POLICY "waitlist_admin_select"
    ON public.waitlist_submissions
    FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles
            WHERE user_profiles.user_id = auth.uid()
            AND user_profiles.status = 'active'
        )
        OR
        -- Admin check: user's email matches admin email
        -- We'll use a function for this (defined below)
        public.is_admin(auth.uid())
    );

-- Only admin can UPDATE (approve/reject)
DROP POLICY IF EXISTS "waitlist_admin_update" ON public.waitlist_submissions;
CREATE POLICY "waitlist_admin_update"
    ON public.waitlist_submissions
    FOR UPDATE
    TO authenticated
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));

-- Only admin can DELETE
DROP POLICY IF EXISTS "waitlist_admin_delete" ON public.waitlist_submissions;
CREATE POLICY "waitlist_admin_delete"
    ON public.waitlist_submissions
    FOR DELETE
    TO authenticated
    USING (public.is_admin(auth.uid()));


-- ── USER PROFILES RLS ─────────────────────────────────────

-- Admin can read all profiles
DROP POLICY IF EXISTS "profiles_admin_select" ON public.user_profiles;
CREATE POLICY "profiles_admin_select"
    ON public.user_profiles
    FOR SELECT
    TO authenticated
    USING (public.is_admin(auth.uid()));

-- Users can read their own profile
DROP POLICY IF EXISTS "profiles_user_select_own" ON public.user_profiles;
CREATE POLICY "profiles_user_select_own"
    ON public.user_profiles
    FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

-- Admin can INSERT (creating profiles on approval)
DROP POLICY IF EXISTS "profiles_admin_insert" ON public.user_profiles;
CREATE POLICY "profiles_admin_insert"
    ON public.user_profiles
    FOR INSERT
    TO authenticated
    WITH CHECK (public.is_admin(auth.uid()));

-- Admin can UPDATE (suspend/reactivate/update)
DROP POLICY IF EXISTS "profiles_admin_update" ON public.user_profiles;
CREATE POLICY "profiles_admin_update"
    ON public.user_profiles
    FOR UPDATE
    TO authenticated
    USING (public.is_admin(auth.uid()))
    WITH CHECK (public.is_admin(auth.uid()));

-- Users can update their own byok_configured flag only
DROP POLICY IF EXISTS "profiles_user_update_byok" ON public.user_profiles;
CREATE POLICY "profiles_user_update_byok"
    ON public.user_profiles
    FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- Admin can DELETE
DROP POLICY IF EXISTS "profiles_admin_delete" ON public.user_profiles;
CREATE POLICY "profiles_admin_delete"
    ON public.user_profiles
    FOR DELETE
    TO authenticated
    USING (public.is_admin(auth.uid()));


-- ── USER USAGE RLS ────────────────────────────────────────

-- Admin can read all usage
DROP POLICY IF EXISTS "usage_admin_select" ON public.user_usage;
CREATE POLICY "usage_admin_select"
    ON public.user_usage
    FOR SELECT
    TO authenticated
    USING (public.is_admin(auth.uid()));

-- Users can read their own usage
DROP POLICY IF EXISTS "usage_user_select_own" ON public.user_usage;
CREATE POLICY "usage_user_select_own"
    ON public.user_usage
    FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

-- Authenticated users can INSERT their own usage record
DROP POLICY IF EXISTS "usage_user_insert" ON public.user_usage;
CREATE POLICY "usage_user_insert"
    ON public.user_usage
    FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

-- Users can UPDATE their own usage (for incrementing counters)
DROP POLICY IF EXISTS "usage_user_update_own" ON public.user_usage;
CREATE POLICY "usage_user_update_own"
    ON public.user_usage
    FOR UPDATE
    TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());


-- ── ADMIN ACTIONS LOG RLS ─────────────────────────────────

-- Only admin can INSERT
DROP POLICY IF EXISTS "actions_admin_insert" ON public.admin_actions_log;
CREATE POLICY "actions_admin_insert"
    ON public.admin_actions_log
    FOR INSERT
    TO authenticated
    WITH CHECK (public.is_admin(auth.uid()));

-- Only admin can SELECT
DROP POLICY IF EXISTS "actions_admin_select" ON public.admin_actions_log;
CREATE POLICY "actions_admin_select"
    ON public.admin_actions_log
    FOR SELECT
    TO authenticated
    USING (public.is_admin(auth.uid()));

-- No UPDATE or DELETE on audit log (immutable)


-- ═══════════════════════════════════════════════════════════
-- HELPER FUNCTIONS
-- ═══════════════════════════════════════════════════════════

-- Admin check function
-- Uses app_metadata to identify admin users.
-- Set via Supabase Dashboard or service_role:
--   UPDATE auth.users SET raw_app_meta_data =
--     raw_app_meta_data || '{"role": "admin"}'
--   WHERE email = 'your-admin@email.com';

CREATE OR REPLACE FUNCTION public.is_admin(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM auth.users
        WHERE id = user_id
        AND raw_app_meta_data ->> 'role' = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;


-- ═══════════════════════════════════════════════════════════
-- INITIAL ADMIN SETUP
-- ═══════════════════════════════════════════════════════════

-- After creating your admin account via the Supabase Dashboard
-- (Authentication → Users → Create User), run this to grant admin role:
--
-- UPDATE auth.users
-- SET raw_app_meta_data = raw_app_meta_data || '{"role": "admin"}'::jsonb
-- WHERE email = 'your-admin@email.com';
--
-- IMPORTANT: Replace 'your-admin@email.com' with your actual admin email.
-- This is a ONE-TIME operation — do not hardcode credentials in application code.
```

#### Step 4: Configure Email Templates

Navigate to Admin Supabase Dashboard → Authentication → Email Templates.

**Confirmation Email** (Magic Link template — customize):

This template is NOT used for waitlist confirmation (since the user is not yet a Supabase Auth user). Instead, we'll send a custom waitlist confirmation email via an Edge Function (see Step 5).

**Invite Email** (used when admin calls `inviteUserByEmail()`):

```html
<h2>You're In! Welcome to ClientHunter Pro 🎉</h2>

<p>Hi there,</p>

<p>Your early access application has been <strong>approved</strong>.</p>

<p>Click the button below to set your password and start finding clients on autopilot:</p>

<p>
  <a href="{{ .ConfirmationURL }}"
     style="display:inline-block; padding:12px 32px; background:#E8A445;
            color:#1A1610; border-radius:8px; text-decoration:none;
            font-weight:700; font-family:'Syne',sans-serif;">
    Set My Password →
  </a>
</p>

<p style="color:#999; font-size:13px;">
  This link expires in 24 hours. If you didn't request this, you can safely ignore this email.
</p>

<p style="color:#666; font-size:12px;">— The ClientHunter Pro Team</p>
```

#### Step 5: Edge Functions for Custom Emails

Create Supabase Edge Functions for emails that can't use built-in templates:

**a) Waitlist Confirmation Email** (`send-waitlist-confirmation`)

Deploy this via Supabase CLI:

```typescript
// supabase/functions/send-waitlist-confirmation/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
// Alternative: use Supabase's built-in SMTP by calling the
// Supabase Management API, or use the project's own SMTP config.

serve(async (req) => {
  const { email, full_name } = await req.json();

  // Option A: Use Supabase's built-in SMTP (via Management API)
  // Option B: Use Resend/SendGrid/Mailgun for transactional emails
  // For simplicity, we'll document using Supabase's REST API to
  // trigger a "magic link" style email, but since the user doesn't
  // have an account yet, we use a direct SMTP approach.

  // Since Supabase Auth emails only work for existing users,
  // for waitlist confirmation we have two options:
  //
  // OPTION 1 (Recommended): Use the admin Supabase project's
  //   built-in SMTP and the `auth.email` config to send via
  //   a custom Edge Function with `fetch` to an SMTP relay.
  //
  // OPTION 2: Store a flag in waitlist_submissions and show the
  //   confirmation message only on the frontend (no email).
  //
  // We'll implement OPTION 2 for Phase 1 (simpler, no extra deps),
  // then upgrade to OPTION 1 in a follow-up if email confirmation
  // is business-critical.

  return new Response(JSON.stringify({ success: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
```

> **Decision**: For Phase 1, the waitlist confirmation is handled **client-side only** (success message after form submission). Actual confirmation emails will be added as a Phase 1.5 enhancement once you configure SMTP in the Admin Supabase project (Settings → Authentication → SMTP Settings). Once SMTP is configured, Supabase Auth email templates work out of the box for invite/magic-link flows.

**b) Rejection Email** (`send-rejection-email`)

```typescript
// supabase/functions/send-rejection-email/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async (req) => {
  const { email, full_name, rejection_reason } = await req.json();

  // Use Supabase's SMTP relay (configured in Dashboard → Settings → SMTP)
  // This is a lightweight function that constructs the email body
  // and sends it via the project's configured SMTP.

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  // For now, log the rejection — actual SMTP sending requires
  // configuring a mail provider in Supabase or using Resend.
  console.log(`Rejection email to ${email}: ${rejection_reason}`);

  return new Response(
    JSON.stringify({ success: true, message: 'Rejection recorded' }),
    { headers: { 'Content-Type': 'application/json' } }
  );
});
```

**c) Suspension Notice** (`send-suspension-notice`)

Same pattern as rejection — Edge Function that sends a notification email.

> **Note**: All three custom email Edge Functions follow the same pattern. Configure SMTP in Admin Supabase Dashboard → Settings → Authentication → SMTP Settings first, then the Edge Functions can use `supabase.auth.admin.generateLink()` pattern or a direct SMTP library.

### 1.2 Environment Variables

Add to `frontend/.env.local`:

```bash
# ── Admin Supabase (Central Authority) ────────────────────
NEXT_PUBLIC_ADMIN_SUPABASE_URL=https://your-admin-project.supabase.co
NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
ADMIN_SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# ── Admin Email (for is_admin check fallback) ─────────────
NEXT_PUBLIC_ADMIN_EMAIL=your-admin@email.com
```

Add to `.env.example` (for documentation):

```bash
# Admin Supabase — Central authority for auth and user management
# Get these from: Supabase Dashboard → Project Settings → API
NEXT_PUBLIC_ADMIN_SUPABASE_URL=
NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY=
ADMIN_SUPABASE_SERVICE_KEY=
NEXT_PUBLIC_ADMIN_EMAIL=
```

### 1.3 Admin Supabase Client (Frontend)

#### [NEW] `frontend/src/lib/admin-supabase.ts`

Client-side Supabase client for the Admin project (used by waitlist form, dashboard auth).

```typescript
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const ADMIN_SUPABASE_URL = process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL!;
const ADMIN_SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY!;

if (!ADMIN_SUPABASE_URL || !ADMIN_SUPABASE_ANON_KEY) {
  throw new Error(
    'Missing NEXT_PUBLIC_ADMIN_SUPABASE_URL or NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY. ' +
    'Check your .env.local file.'
  );
}

// Singleton client for the Admin Supabase project
let adminClient: SupabaseClient | null = null;

export function getAdminSupabase(): SupabaseClient {
  if (!adminClient) {
    adminClient = createClient(ADMIN_SUPABASE_URL, ADMIN_SUPABASE_ANON_KEY);
  }
  return adminClient;
}
```

#### [NEW] `frontend/src/lib/admin-supabase-server.ts`

Server-side Supabase client with service role (for admin API routes).

```typescript
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const ADMIN_SUPABASE_URL = process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL!;
const ADMIN_SUPABASE_SERVICE_KEY = process.env.ADMIN_SUPABASE_SERVICE_KEY!;

let serviceClient: SupabaseClient | null = null;

export function getAdminSupabaseService(): SupabaseClient {
  if (!serviceClient) {
    if (!ADMIN_SUPABASE_URL || !ADMIN_SUPABASE_SERVICE_KEY) {
      throw new Error(
        'Missing Admin Supabase service credentials. Check your .env.local file.'
      );
    }
    serviceClient = createClient(ADMIN_SUPABASE_URL, ADMIN_SUPABASE_SERVICE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return serviceClient;
}
```

#### [NEW] `frontend/src/lib/admin-supabase-ssr.ts`

SSR-compatible client that handles cookies for auth sessions.

```typescript
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createAdminServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // setAll was called from a Server Component — safe to ignore
          }
        },
      },
    }
  );
}
```

#### [NEW] `frontend/src/lib/admin-supabase-browser.ts`

Browser client for the Admin Supabase (session-aware, for dashboard auth).

```typescript
'use client';

import { createBrowserClient } from '@supabase/ssr';

export function createAdminBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY!
  );
}
```

### 1.4 Waitlist Page (`/waitlist`)

Lives under the `(marketing)` route group, inherits Desert Mirage design.

#### [NEW] `frontend/src/app/(marketing)/waitlist/page.tsx`

```
Route: /waitlist
Layout: (marketing)/layout.tsx (inherits Desert Mirage: Syne/Karla, LenisProvider, CustomCursor)
```

**Component Specification:**

```typescript
// Page metadata (server component)
export const metadata: Metadata = {
  title: 'Join the Waitlist — ClientHunter Pro',
  description: 'Apply for early access to the AI-powered lead generation platform for web agencies.',
};

// Page renders the WaitlistForm client component
export default function WaitlistPage() {
  return <WaitlistForm />;
}
```

#### [NEW] `frontend/src/app/(marketing)/waitlist/WaitlistForm.tsx`

Client component with the full questionnaire form.

**Props:** None (standalone)

**State:**

```typescript
interface WaitlistFormData {
  fullName: string;
  email: string;
  businessType: string;           // dropdown
  location: string;
  revenueRange: string;           // dropdown
  clientAcquisitionMethods: string[]; // multi-select checkboxes
  biggestPainPoint: string;       // textarea, 200 char max
  referralSource: string;         // dropdown
}

type FormStatus = 'idle' | 'submitting' | 'success' | 'error' | 'duplicate';
```

**Behavior:**

1. Renders a multi-step or single-page form with all 8 fields
2. Client-side validation (all fields required, email format, 200 char limit on pain point)
3. On submit:
   - Set status to `'submitting'`
   - Call `getAdminSupabase().from('waitlist_submissions').insert({...})`
   - If unique constraint violation on email → set status to `'duplicate'`
   - If success → set status to `'success'`, play success animation
   - If other error → set status to `'error'`, show error message
4. Success state: animated checkmark + message "Thanks for applying! Our team will review your application. You'll receive an email when you're approved."
5. Duplicate state: message "You've already applied! We'll be in touch soon."

**Design:**

- Full-page layout, centered card with glassmorphic background (`dm-card-glass`)
- Background: subtle radial gradient from center (amber glow)
- Heading: "Apply for Early Access" in Syne bold
- Subheading: "Join 200+ agency owners already on the waitlist" in Karla
- Form inputs: custom-styled with Desert Mirage tokens (dark sand inputs, amber focus rings)
- Submit button: `MagneticButton` component with "Submit Application →"
- Progress indicator: numbered steps or a progress bar (if multi-step)

**Form Field Specifications:**

| # | Field | Type | Options | Validation |
|---|-------|------|---------|------------|
| 1 | Full Name | `<input type="text">` | — | Required, min 2 chars |
| 2 | Email Address | `<input type="email">` | — | Required, valid email format |
| 3 | Business Type / Industry | `<select>` | Web Design, Digital Marketing, SEO Agency, Social Media, Content Creation, Other | Required |
| 4 | Location / City | `<input type="text">` | — | Required |
| 5 | Monthly Revenue Range | `<select>` | $0–1k, $1k–5k, $5k–10k, $10k–25k, $25k+ | Required |
| 6 | How do you find clients? | Multi-select checkboxes | Cold Email, Referrals, Social Media, Paid Ads, Networking Events, Freelance Platforms, Other | At least 1 required |
| 7 | Biggest pain point | `<textarea>` | — | Required, max 200 chars, char counter |
| 8 | How did you hear about us? | `<select>` | Twitter/X, LinkedIn, YouTube, Friend/Colleague, Google Search, Other | Required |

#### [NEW] `frontend/src/app/(marketing)/waitlist/waitlist.css`

Additional CSS scoped to the waitlist page — custom form input styles matching Desert Mirage.

```css
/* Desert Mirage form inputs */
.dm-input {
  width: 100%;
  padding: 0.875rem 1rem;
  background: oklch(0.12 0.02 65 / 0.8);
  border: 1px solid var(--dm-border);
  border-radius: 0.75rem;
  color: var(--dm-text-primary);
  font-family: var(--dm-font-body);
  font-size: var(--dm-text-base);
  transition: border-color var(--dm-duration-fast) var(--dm-ease-out),
              box-shadow var(--dm-duration-fast) var(--dm-ease-out);
  outline: none;
}

.dm-input:focus {
  border-color: var(--dm-accent-amber);
  box-shadow: 0 0 0 3px oklch(0.75 0.15 75 / 0.15);
}

.dm-input::placeholder {
  color: var(--dm-text-muted);
}

.dm-input-error {
  border-color: var(--dm-accent-coral);
  box-shadow: 0 0 0 3px oklch(0.65 0.18 30 / 0.15);
}

.dm-select {
  /* Same as .dm-input plus custom dropdown arrow */
  appearance: none;
  background-image: url("data:image/svg+xml,..."); /* Custom amber chevron */
  background-repeat: no-repeat;
  background-position: right 1rem center;
  background-size: 1rem;
  padding-right: 2.5rem;
}

.dm-checkbox-group {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.dm-checkbox-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: oklch(0.12 0.02 65 / 0.5);
  border: 1px solid var(--dm-border);
  border-radius: 0.5rem;
  cursor: pointer;
  transition: all var(--dm-duration-fast) var(--dm-ease-out);
  font-family: var(--dm-font-body);
  font-size: var(--dm-text-sm);
  color: var(--dm-text-body);
}

.dm-checkbox-label:has(input:checked) {
  border-color: var(--dm-accent-amber);
  background: oklch(0.75 0.15 75 / 0.08);
  color: var(--dm-text-primary);
}

.dm-textarea {
  /* Same as .dm-input */
  resize: vertical;
  min-height: 100px;
  max-height: 200px;
}

.dm-char-counter {
  font-family: var(--dm-font-body);
  font-size: var(--dm-text-xs);
  color: var(--dm-text-muted);
  text-align: right;
}

.dm-char-counter-warn {
  color: var(--dm-accent-coral);
}

/* Success animation */
@keyframes dm-success-check {
  0% { stroke-dashoffset: 100; }
  100% { stroke-dashoffset: 0; }
}

@keyframes dm-success-fade-in {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}
```

### 1.5 Auth Middleware

#### [NEW] `frontend/src/middleware.ts`

Next.js middleware for route protection.

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

// Routes that require authentication
const PROTECTED_ROUTES = ['/dashboard', '/leads', '/pipeline', '/voice', '/templates', '/settings'];
const ADMIN_ROUTES = ['/admin'];
const PUBLIC_ROUTES = ['/', '/waitlist', '/admin/login'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for public routes and static assets
  if (
    PUBLIC_ROUTES.some(route => pathname === route) ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Create Admin Supabase client for session check
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_ADMIN_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  // Dashboard routes: require authenticated user
  if (PROTECTED_ROUTES.some(route => pathname.startsWith(route))) {
    if (!user) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }

    // Check user status (suspended check)
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('status')
      .eq('user_id', user.id)
      .single();

    if (profile?.status === 'suspended') {
      return NextResponse.redirect(new URL('/suspended', request.url));
    }
  }

  // Admin routes (except login): require authenticated admin
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    if (!user) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }

    // Check admin role in app_metadata
    const isAdmin = user.app_metadata?.role === 'admin';
    if (!isAdmin) {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
```

### 1.6 TypeScript Types

#### [NEW] `frontend/src/types/admin.ts`

Shared types for the admin system.

```typescript
// ── Waitlist ──────────────────────────────────────────────

export type BusinessType =
  | 'web_design'
  | 'digital_marketing'
  | 'seo_agency'
  | 'social_media'
  | 'content_creation'
  | 'other';

export type RevenueRange = '0-1k' | '1k-5k' | '5k-10k' | '10k-25k' | '25k+';

export type ClientAcquisitionMethod =
  | 'cold_email'
  | 'referrals'
  | 'social_media'
  | 'paid_ads'
  | 'networking_events'
  | 'freelance_platforms'
  | 'other';

export type ReferralSource =
  | 'twitter_x'
  | 'linkedin'
  | 'youtube'
  | 'friend_colleague'
  | 'google_search'
  | 'other';

export type WaitlistStatus = 'pending' | 'approved' | 'rejected';

export interface WaitlistSubmission {
  id: string;
  full_name: string;
  email: string;
  business_type: BusinessType;
  location: string;
  revenue_range: RevenueRange;
  client_acquisition_methods: ClientAcquisitionMethod[];
  biggest_pain_point: string;
  referral_source: ReferralSource;
  status: WaitlistStatus;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WaitlistFormData {
  fullName: string;
  email: string;
  businessType: BusinessType;
  location: string;
  revenueRange: RevenueRange;
  clientAcquisitionMethods: ClientAcquisitionMethod[];
  biggestPainPoint: string;
  referralSource: ReferralSource;
}

// ── User Profiles ─────────────────────────────────────────

export type UserStatus = 'active' | 'suspended' | 'deleted';

export interface UserProfile {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  business_type: BusinessType;
  location: string | null;
  revenue_range: RevenueRange | null;
  status: UserStatus;
  suspended_reason: string | null;
  waitlist_submission_id: string | null;
  byok_configured: boolean;
  approved_at: string;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

// ── Usage ─────────────────────────────────────────────────

export interface UserUsage {
  id: string;
  user_id: string;
  scrape_count: number;
  pipeline_run_count: number;
  call_count: number;
  email_sent_count: number;
  whatsapp_sent_count: number;
  last_active_at: string | null;
  created_at: string;
  updated_at: string;
}

// ── Admin Actions ─────────────────────────────────────────

export type AdminAction =
  | 'approve_user'
  | 'reject_user'
  | 'suspend_user'
  | 'reactivate_user'
  | 'delete_user'
  | 'update_user'
  | 'view_user';

export interface AdminActionLog {
  id: string;
  admin_id: string;
  action: AdminAction;
  target_user_id: string | null;
  target_email: string | null;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}
```

### 1.7 Verification Checklist — Phase 1

- [x] Admin Supabase project created and credentials collected
- [x] All 4 tables (`waitlist`, `user_profiles`, `user_usage`, `admin_actions_log`) created with correct schema
- [x] RLS policies enabled and tested: anon can INSERT into waitlist, cannot SELECT
- [x] `is_admin()` function deployed and returns `true` for admin user, `false` for regular users
- [x] Admin user created in Auth and `app_metadata.role = 'admin'` set
- [x] Environment variables added to `.env.local` and `.env.example`
- [x] `admin-supabase.ts` client created and can connect to Admin Supabase
- [x] `/waitlist` page renders with Desert Mirage theme (Syne/Karla fonts, dark sand, custom cursor)
- [x] Waitlist form renders with simplified 2-step flow
- [x] Form submission successfully INSERTs into `waitlist`
- [x] Duplicate email detection works (shows "already applied" message)
- [x] Success animation plays after submission
- [x] Invite email template configured in Admin Supabase Dashboard
- [x] Middleware redirects unauthenticated users from dashboard to login
- [x] TypeScript types compile without errors (`pnpm typecheck`)

---

## Phase 2 — Admin Panel

### 2.1 Route Group Structure

Create a new `(admin)` route group with its own layout (no Desert Mirage design — clean shadcn/ui).

```
frontend/src/app/(admin)/
├── layout.tsx              ← Admin layout (no Desert Mirage, no CustomCursor)
├── admin/
│   ├── page.tsx            ← Dashboard overview (/admin)
│   ├── login/
│   │   └── page.tsx        ← Admin login (/admin/login)
│   ├── waitlist/
│   │   └── page.tsx        ← Waitlist management (/admin/waitlist)
│   ├── users/
│   │   ├── page.tsx        ← User list (/admin/users)
│   │   └── [id]/
│   │       └── page.tsx    ← User detail (/admin/users/[id])
│   └── usage/
│       └── page.tsx        ← Usage dashboard (/admin/usage)
```

### 2.2 Admin Layout

#### [NEW] `frontend/src/app/(admin)/layout.tsx`

```typescript
// NO 'use client' — server component for metadata
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    default: 'Admin — ClientHunter Pro',
    template: '%s | Admin — ClientHunter Pro',
  },
  robots: { index: false, follow: false }, // No indexing for admin
};

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      {children}
    </div>
  );
}
```

**Design:** Uses the dashboard's existing design system (globals.css — Orbitron + JetBrains Mono, dark industrial theme). No Desert Mirage tokens, no custom cursor, no Lenis smooth scrolling.

### 2.3 Admin Login Page

#### [NEW] `frontend/src/app/(admin)/admin/login/page.tsx`

**Component: `AdminLoginPage`**

**State:**
```typescript
interface LoginState {
  email: string;
  password: string;
  status: 'idle' | 'loading' | 'error';
  errorMessage: string;
}
```

**Behavior:**
1. Renders email + password form using shadcn/ui `Input`, `Button`, `Card` components
2. On submit: calls `getAdminSupabase().auth.signInWithPassword({ email, password })`
3. If success → `router.push('/admin')`
4. If error → show error message in a destructive `Alert`
5. If already authenticated + admin → redirect to `/admin` automatically

**Design:**
- Centered card on dark background
- ClientHunter Pro logo at top
- "Admin Login" heading
- Email + password fields
- "Sign In" button (primary amber)
- No "forgot password" link (admin manages own password via Supabase Dashboard)

### 2.4 Admin Dashboard

#### [NEW] `frontend/src/app/(admin)/admin/page.tsx`

**Component: `AdminDashboard`**

Server component that fetches aggregate stats.

**Data Fetched:**
```typescript
interface DashboardStats {
  totalUsers: number;           // COUNT from user_profiles
  pendingApprovals: number;     // COUNT from waitlist_submissions WHERE status = 'pending'
  activeUsers: number;          // COUNT from user_profiles WHERE status = 'active'
  suspendedUsers: number;       // COUNT from user_profiles WHERE status = 'suspended'
  totalWaitlist: number;        // COUNT from waitlist_submissions
  recentSubmissions: WaitlistSubmission[]; // Last 5 submissions
  recentUsers: UserProfile[];   // Last 5 approved users
}
```

**Layout:**
```
┌──────────────────────────────────────────────────────────┐
│  Admin Header (logo + nav: Dashboard | Waitlist | Users  │
│                                       | Usage | Logout)  │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐       │
│  │ Pending  │ │ Active  │ │Suspended│ │  Total  │       │
│  │   12     │ │   45    │ │    3    │ │   89    │       │
│  │approvals │ │ users   │ │ users   │ │waitlist │       │
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘       │
│                                                          │
│  Recent Waitlist Submissions          Recent Users       │
│  ┌─────────────────────────┐   ┌──────────────────────┐  │
│  │ Name  Email  Status  ↗ │   │ Name  Status  Joined │  │
│  │ ...                    │   │ ...                   │  │
│  │ ...                    │   │ ...                   │  │
│  └─────────────────────────┘   └──────────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

**Components Used:**
- `Card`, `CardHeader`, `CardTitle`, `CardContent` (shadcn/ui)
- `Badge` for status indicators
- `Table` for recent items
- Custom `AdminSidebar` or `AdminHeader` component

### 2.5 Admin Navigation

#### [NEW] `frontend/src/components/admin/AdminHeader.tsx`

Persistent header across all admin pages.

```typescript
interface AdminHeaderProps {
  currentPage: 'dashboard' | 'waitlist' | 'users' | 'usage';
}
```

**Elements:**
- Logo: "CH Pro Admin"
- Nav links: Dashboard, Waitlist, Users, Usage
- Active state: amber underline on current page
- Right side: admin email badge + "Sign Out" button
- Sign out: calls `getAdminSupabase().auth.signOut()` → redirect to `/admin/login`

### 2.6 Waitlist Management Page

#### [NEW] `frontend/src/app/(admin)/admin/waitlist/page.tsx`

**Component: `WaitlistManagementPage`**

**Features:**
- Full table of all waitlist submissions
- Columns: Name, Email, Business Type, Revenue, Status, Submitted Date, Actions
- Status badges: `pending` (yellow), `approved` (green), `rejected` (red)
- Filter by status (tabs: All | Pending | Approved | Rejected)
- Search by name or email
- Sort by submission date (newest first by default)
- Expandable row to view full questionnaire answers

**Actions Per Row:**
1. **View Details** — Expands to show all 8 answers
2. **Approve** — Opens confirmation dialog, then:
   - Calls server action → `getAdminSupabaseService().auth.admin.inviteUserByEmail(email)`
   - Updates `waitlist_submissions.status = 'approved'`
   - Creates `user_profiles` record
   - Logs to `admin_actions_log`
3. **Reject** — Opens dialog with optional rejection reason textarea:
   - Updates `waitlist_submissions.status = 'rejected'`
   - Updates `waitlist_submissions.rejection_reason`
   - Optionally triggers rejection email Edge Function
   - Logs to `admin_actions_log`

**Server Actions:**

#### [NEW] `frontend/src/app/(admin)/admin/waitlist/actions.ts`

```typescript
'use server';

import { getAdminSupabaseService } from '@/lib/admin-supabase-server';

export async function approveWaitlistSubmission(submissionId: string, email: string) {
  const supabase = getAdminSupabaseService();

  // 1. Invite user via Supabase Auth
  const { data: inviteData, error: inviteError } =
    await supabase.auth.admin.inviteUserByEmail(email);

  if (inviteError) throw new Error(`Failed to invite: ${inviteError.message}`);

  // 2. Update submission status
  await supabase
    .from('waitlist_submissions')
    .update({
      status: 'approved',
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', submissionId);

  // 3. Get submission data for profile creation
  const { data: submission } = await supabase
    .from('waitlist_submissions')
    .select('*')
    .eq('id', submissionId)
    .single();

  // 4. Create user profile
  if (inviteData.user) {
    await supabase.from('user_profiles').insert({
      user_id: inviteData.user.id,
      full_name: submission.full_name,
      email: submission.email,
      business_type: submission.business_type,
      location: submission.location,
      revenue_range: submission.revenue_range,
      waitlist_submission_id: submissionId,
      status: 'active',
    });

    // 5. Create initial usage record
    await supabase.from('user_usage').insert({
      user_id: inviteData.user.id,
    });
  }

  // 6. Log admin action
  await supabase.from('admin_actions_log').insert({
    admin_id: (await supabase.auth.getUser()).data.user?.id,
    action: 'approve_user',
    target_user_id: inviteData.user?.id,
    target_email: email,
    metadata: { submission_id: submissionId },
  });

  return { success: true, userId: inviteData.user?.id };
}

export async function rejectWaitlistSubmission(
  submissionId: string,
  email: string,
  reason?: string
) {
  const supabase = getAdminSupabaseService();

  await supabase
    .from('waitlist_submissions')
    .update({
      status: 'rejected',
      rejection_reason: reason || null,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', submissionId);

  // Log admin action
  await supabase.from('admin_actions_log').insert({
    admin_id: (await supabase.auth.getUser()).data.user?.id,
    action: 'reject_user',
    target_email: email,
    metadata: { submission_id: submissionId, reason },
  });

  // TODO: Trigger rejection email Edge Function

  return { success: true };
}
```

### 2.7 User Management Page

#### [NEW] `frontend/src/app/(admin)/admin/users/page.tsx`

**Component: `UserManagementPage`**

**Features:**
- Full table of all approved users (from `user_profiles`)
- Columns: Name, Email, Business Type, Status, BYOK Configured, Last Login, Joined Date, Actions
- Status badges: `active` (green), `suspended` (orange), `deleted` (red)
- Filter by status (tabs: All | Active | Suspended)
- Search by name or email
- Filter by business type (dropdown)
- Sort by joined date, last login, name

**Actions Per Row:**
1. **View Details** → Navigate to `/admin/users/[id]`
2. **Suspend** (if active) → Confirmation dialog with reason → updates `user_profiles.status = 'suspended'`
3. **Reactivate** (if suspended) → Updates `user_profiles.status = 'active'`
4. **Delete** → Destructive confirmation dialog → removes from Auth + DB

### 2.8 User Detail Page

#### [NEW] `frontend/src/app/(admin)/admin/users/[id]/page.tsx`

**Component: `UserDetailPage`**

**Sections:**
1. **Profile Header** — Name, email, status badge, avatar placeholder, joined date
2. **Questionnaire Answers** — Full answers from their waitlist submission
3. **Account Status** — Active/Suspended with action buttons
4. **Usage Metrics** — Card grid showing scrape count, pipeline runs, calls, emails, WhatsApp messages
5. **Login History** — From Supabase Auth audit logs (`auth.audit_log_entries`)
6. **Admin Actions Log** — All admin actions taken on this user

**Actions:**
- **Suspend User** — Sets status to 'suspended', shows dialog for reason
- **Reactivate User** — Sets status back to 'active'
- **Delete User** — Destructive action: removes from Auth (`supabase.auth.admin.deleteUser(userId)`) + deletes profile + usage records
- **Back to Users** — Navigate back to `/admin/users`

**Server Actions:**

#### [NEW] `frontend/src/app/(admin)/admin/users/actions.ts`

```typescript
'use server';

import { getAdminSupabaseService } from '@/lib/admin-supabase-server';

export async function suspendUser(userId: string, reason?: string) {
  const supabase = getAdminSupabaseService();

  await supabase
    .from('user_profiles')
    .update({
      status: 'suspended',
      suspended_reason: reason || null,
    })
    .eq('user_id', userId);

  await supabase.from('admin_actions_log').insert({
    admin_id: (await supabase.auth.getUser()).data.user?.id,
    action: 'suspend_user',
    target_user_id: userId,
    metadata: { reason },
  });

  // TODO: Trigger suspension email

  return { success: true };
}

export async function reactivateUser(userId: string) {
  const supabase = getAdminSupabaseService();

  await supabase
    .from('user_profiles')
    .update({
      status: 'active',
      suspended_reason: null,
    })
    .eq('user_id', userId);

  await supabase.from('admin_actions_log').insert({
    admin_id: (await supabase.auth.getUser()).data.user?.id,
    action: 'reactivate_user',
    target_user_id: userId,
  });

  // TODO: Trigger reactivation email

  return { success: true };
}

export async function deleteUser(userId: string) {
  const supabase = getAdminSupabaseService();

  // 1. Delete from Supabase Auth
  const { error: authError } = await supabase.auth.admin.deleteUser(userId);
  if (authError) throw new Error(`Auth deletion failed: ${authError.message}`);

  // 2. Profile and usage will cascade-delete via FK ON DELETE CASCADE

  // 3. Log the action
  await supabase.from('admin_actions_log').insert({
    admin_id: (await supabase.auth.getUser()).data.user?.id,
    action: 'delete_user',
    target_user_id: userId,
  });

  return { success: true };
}
```

### 2.9 Usage Dashboard (Admin)

#### [NEW] `frontend/src/app/(admin)/admin/usage/page.tsx`

**Component: `UsageDashboardPage`**

**Sections:**
1. **Aggregate Stats** — Total scrapes, pipeline runs, calls, emails, WhatsApp messages across all users
2. **Top Users Table** — Ranked by total activity (sum of all counters)
3. **Per-User Breakdown** — Searchable table with individual usage metrics
4. **Activity Timeline** — Chart showing daily/weekly active users (based on `last_active_at`)

**Components Used:**
- `Card` for stat cards
- `Table` for user rankings
- `Badge` for activity status
- Optional: Recharts or custom chart component for timeline

### 2.10 Verification Checklist — Phase 2

- [x] `(admin)` route group created with correct layout (no Desert Mirage)
- [x] `/admin/login` renders login form, authenticates via Admin Supabase
- [x] Non-admin users are redirected away from admin routes (middleware)
- [x] `/admin` dashboard loads and displays correct aggregate stats
- [x] `/admin/waitlist` shows all submissions with correct status badges
- [x] Approve action: inviteUserByEmail sends invite email, creates profile + usage record
- [x] Reject action: updates status, stores reason, logs action
- [x] `/admin/users` shows all users with filtering and search
- [x] Suspend/reactivate/delete actions work correctly
- [x] `/admin/users/[id]` shows full user detail with questionnaire answers
- [x] Admin actions are logged to `admin_actions_log`
- [x] Sign out works and redirects to `/admin/login`
- [x] All admin pages are mobile-responsive (table → card layout on small screens)

---

## Phase 3 — Usage Tracking

### 3.1 Usage Schema

Already defined in Phase 1 (`user_usage` table). This phase implements the frontend reporting mechanism.

### 3.2 Reporting Hook (Frontend)

#### [NEW] `frontend/src/hooks/useUsageReporter.ts`

A React hook that reports usage metrics back to Admin Supabase in the background.

```typescript
'use client';

import { useCallback } from 'react';
import { createAdminBrowserClient } from '@/lib/admin-supabase-browser';

type UsageMetric =
  | 'scrape_count'
  | 'pipeline_run_count'
  | 'call_count'
  | 'email_sent_count'
  | 'whatsapp_sent_count';

export function useUsageReporter() {
  const reportUsage = useCallback(async (metric: UsageMetric, increment: number = 1) => {
    try {
      const supabase = createAdminBrowserClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) return; // Not authenticated — skip silently

      // Upsert: increment the counter and update last_active_at
      // Uses a Supabase RPC function for atomic increment
      await supabase.rpc('increment_usage', {
        p_user_id: user.id,
        p_metric: metric,
        p_increment: increment,
      });
    } catch (error) {
      // Non-blocking: log but don't throw
      console.warn('[UsageReporter] Failed to report usage:', error);
    }
  }, []);

  return { reportUsage };
}
```

#### SQL Function for Atomic Increment

Add to Admin Supabase SQL:

```sql
-- Atomic usage increment function
-- Called from frontend via supabase.rpc('increment_usage', {...})

CREATE OR REPLACE FUNCTION public.increment_usage(
    p_user_id UUID,
    p_metric TEXT,
    p_increment INTEGER DEFAULT 1
)
RETURNS VOID AS $$
BEGIN
    -- Upsert: create row if not exists, then increment
    INSERT INTO public.user_usage (user_id)
    VALUES (p_user_id)
    ON CONFLICT (user_id) DO NOTHING;

    -- Dynamic column update based on metric name
    EXECUTE format(
        'UPDATE public.user_usage SET %I = %I + $1, last_active_at = now() WHERE user_id = $2',
        p_metric, p_metric
    ) USING p_increment, p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 3.3 Integration Points

Where to call `reportUsage()` in existing dashboard code:

| Action | File | Hook Call |
|--------|------|-----------|
| Scrape completes | `frontend/src/app/(dashboard)/leads/` (scraper UI) | `reportUsage('scrape_count', scrapedCount)` |
| Pipeline run starts | `frontend/src/app/(dashboard)/pipeline/` | `reportUsage('pipeline_run_count', 1)` |
| Voice call made | `frontend/src/app/(dashboard)/voice/` | `reportUsage('call_count', 1)` |
| Email sent | Outbound agent (wherever emails are dispatched) | `reportUsage('email_sent_count', 1)` |
| WhatsApp sent | Outbound agent (WhatsApp flow) | `reportUsage('whatsapp_sent_count', 1)` |

**Implementation:** Add `useUsageReporter()` to each page and call `reportUsage()` in the success callback of each action. This is **non-blocking** — the main action proceeds regardless of whether the reporting call succeeds.

### 3.4 Verification Checklist — Phase 3

- [x] `increment_usage` RPC function deployed to Admin Supabase
- [x] `useUsageReporter` hook created and exported
- [x] Hook successfully increments usage counters in `user_usage` table
- [x] `last_active_at` is updated on each usage report
- [x] Reporting is non-blocking: dashboard actions work even if reporting fails
- [x] Usage dashboard (`/admin/usage`) displays accurate per-user metrics
- [x] Aggregate stats on admin dashboard reflect total usage correctly

---

## Phase 4 — Access Control Integration

### 4.1 Dashboard Auth Guard

#### [NEW] `frontend/src/components/auth/AuthProvider.tsx`

Client-side auth context provider that wraps the dashboard layout.

```typescript
'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { createAdminBrowserClient } from '@/lib/admin-supabase-browser';
import type { User } from '@supabase/supabase-js';
import type { UserProfile } from '@/types/admin';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  isLoading: true,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const supabase = createAdminBrowserClient();

    // Get initial session
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      if (user) {
        supabase
          .from('user_profiles')
          .select('*')
          .eq('user_id', user.id)
          .single()
          .then(({ data }) => {
            setProfile(data);
            setIsLoading(false);
          });
      } else {
        setIsLoading(false);
      }
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setUser(session?.user ?? null);
        if (session?.user) {
          const { data } = await supabase
            .from('user_profiles')
            .select('*')
            .eq('user_id', session.user.id)
            .single();
          setProfile(data);
        } else {
          setProfile(null);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    const supabase = createAdminBrowserClient();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    window.location.href = '/admin/login';
  };

  return (
    <AuthContext.Provider value={{ user, profile, isLoading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
```

### 4.2 Dashboard Layout Update

#### [MODIFY] `frontend/src/app/(dashboard)/layout.tsx`

Wrap the existing dashboard layout with `AuthProvider` and add auth checks.

```typescript
'use client';

import { TooltipProvider } from '@/components/ui/tooltip';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthProvider, useAuth } from '@/components/auth/AuthProvider';

interface DashboardGroupLayoutProps {
  children: React.ReactNode;
}

function DashboardContent({ children }: { children: React.ReactNode }) {
  const { isLoading, user, profile } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!user) {
    // Middleware should catch this, but as a fallback:
    window.location.href = '/admin/login';
    return null;
  }

  if (profile?.status === 'suspended') {
    window.location.href = '/suspended';
    return null;
  }

  return <DashboardLayout>{children}</DashboardLayout>;
}

export default function DashboardGroupLayout({ children }: DashboardGroupLayoutProps) {
  return (
    <AuthProvider>
      <TooltipProvider>
        <DashboardContent>{children}</DashboardContent>
      </TooltipProvider>
    </AuthProvider>
  );
}
```

### 4.3 Suspended User Page

#### [NEW] `frontend/src/app/suspended/page.tsx`

```typescript
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Account Suspended — ClientHunter Pro',
};

export default function SuspendedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="max-w-md text-center space-y-6 p-8">
        {/* Red warning icon */}
        <div className="mx-auto w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
          <svg className="w-8 h-8 text-destructive" /* ShieldX icon */ />
        </div>

        <h1 className="text-2xl font-bold text-foreground">
          Account Suspended
        </h1>

        <p className="text-muted-foreground">
          Your account has been temporarily suspended. If you believe this is
          an error, please contact support.
        </p>

        <a
          href="mailto:support@clienthunterpro.com"
          className="inline-block px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium"
        >
          Contact Support
        </a>
      </div>
    </div>
  );
}
```

### 4.4 Settings Page Updates (BYOK Flow)

#### [MODIFY] `frontend/src/app/(dashboard)/settings/page.tsx`

After the user saves their BYOK credentials (Supabase URL + Key), update the `user_profiles.byok_configured` flag in Admin Supabase.

Add to the existing save handler:

```typescript
// After saving BYOK credentials to localStorage:
try {
  const adminSupabase = createAdminBrowserClient();
  const { data: { user } } = await adminSupabase.auth.getUser();
  if (user) {
    await adminSupabase
      .from('user_profiles')
      .update({ byok_configured: true })
      .eq('user_id', user.id);
  }
} catch {
  // Non-critical — don't block the user
}
```

### 4.5 Dashboard Login Flow

#### [NEW] `frontend/src/app/(dashboard)/login/page.tsx`

User login page (distinct from admin login).

```typescript
// Same pattern as admin login, but:
// 1. Uses Admin Supabase for auth (same project)
// 2. After login, checks user_profiles.status
// 3. If active → redirect to /dashboard
// 4. If suspended → redirect to /suspended
// 5. Different visual design (ClientHunter Pro branding, not "Admin")
```

### 4.6 Verification Checklist — Phase 4

- [x] `AuthProvider` wraps dashboard layout and provides `useAuth()` hook
- [x] Dashboard shows loading spinner while checking auth
- [x] Unauthenticated users redirect to login page
- [x] Suspended users redirect to `/suspended` page
- [x] `/suspended` page renders with appropriate messaging
- [x] Settings page updates `byok_configured` in Admin Supabase after saving BYOK credentials
- [x] Dashboard login page authenticates users via Admin Supabase
- [x] Middleware correctly protects all dashboard and admin routes
- [x] Auth session persists across page navigation (no re-login on each page)
- [x] Sign out clears session and redirects to login

---

## Phase 5 — PricingScene CTA Update

### 5.1 Update PricingScene

#### [MODIFY] `frontend/src/app/(marketing)/components/PricingScene.tsx`

Change the CTA button from `href="#book-demo"` to `href="/waitlist"`:

```diff
- <MagneticButton variant="filled" href="#book-demo">
+ <MagneticButton variant="filled" href="/waitlist">
    Get Early Access →
  </MagneticButton>
```

### 5.2 Update FinalCTAScene

#### [MODIFY] `frontend/src/app/(marketing)/components/FinalCTAScene.tsx`

Similarly update any CTA buttons that should link to the waitlist page.

### 5.3 Verification Checklist — Phase 5

- [x] PricingScene "Get Early Access" CTA navigates to `/waitlist`
- [x] FinalCTAScene CTA navigates to `/waitlist`
- [x] Navigation from landing page to waitlist is smooth
- [x] Desert Mirage design is consistent between landing page and waitlist page

---

## New File Structure (Final State)

```
frontend/src/
├── app/
│   ├── (marketing)/
│   │   ├── layout.tsx                          (existing)
│   │   ├── landing.css                         (existing)
│   │   ├── page.tsx                            (existing)
│   │   ├── waitlist/                           [NEW]
│   │   │   ├── page.tsx                        [NEW] — Waitlist page (SSR metadata)
│   │   │   ├── WaitlistForm.tsx                [NEW] — Client form component
│   │   │   └── waitlist.css                    [NEW] — Desert Mirage form styles
│   │   └── components/
│   │       ├── PricingScene.tsx                 [MODIFY] — CTA → /waitlist
│   │       ├── FinalCTAScene.tsx                [MODIFY] — CTA → /waitlist
│   │       └── (all other components)          (existing, no changes)
│   │
│   ├── (admin)/                                [NEW] — Admin route group
│   │   ├── layout.tsx                          [NEW] — Admin layout (clean shadcn)
│   │   └── admin/
│   │       ├── page.tsx                        [NEW] — Admin dashboard overview
│   │       ├── login/
│   │       │   └── page.tsx                    [NEW] — Admin login
│   │       ├── waitlist/
│   │       │   ├── page.tsx                    [NEW] — Waitlist management table
│   │       │   └── actions.ts                  [NEW] — Server actions (approve/reject)
│   │       ├── users/
│   │       │   ├── page.tsx                    [NEW] — User management table
│   │       │   ├── actions.ts                  [NEW] — Server actions (suspend/reactivate/delete)
│   │       │   └── [id]/
│   │       │       └── page.tsx                [NEW] — User detail page
│   │       └── usage/
│   │           └── page.tsx                    [NEW] — Usage metrics dashboard
│   │
│   ├── (dashboard)/
│   │   ├── layout.tsx                          [MODIFY] — Add AuthProvider wrapper
│   │   ├── login/
│   │   │   └── page.tsx                        [NEW] — User login page
│   │   └── (all existing routes)               (existing, no changes)
│   │
│   ├── suspended/
│   │   └── page.tsx                            [NEW] — Suspended user page
│   │
│   ├── layout.tsx                              (existing, no changes)
│   └── globals.css                             (existing, no changes)
│
├── components/
│   ├── admin/
│   │   ├── AdminHeader.tsx                     [NEW] — Admin nav header
│   │   ├── WaitlistTable.tsx                   [NEW] — Reusable waitlist data table
│   │   ├── UserTable.tsx                       [NEW] — Reusable user data table
│   │   ├── StatCard.tsx                        [NEW] — Dashboard metric card
│   │   ├── ApproveDialog.tsx                   [NEW] — Approval confirmation dialog
│   │   ├── RejectDialog.tsx                    [NEW] — Rejection dialog with reason
│   │   ├── SuspendDialog.tsx                   [NEW] — Suspension dialog with reason
│   │   └── DeleteDialog.tsx                    [NEW] — Destructive delete confirmation
│   │
│   ├── auth/
│   │   └── AuthProvider.tsx                    [NEW] — Auth context provider
│   │
│   └── ui/                                     (existing shadcn components)
│       ├── dialog.tsx                          [NEW — add via shadcn CLI]
│       ├── textarea.tsx                        [NEW — add via shadcn CLI]
│       ├── checkbox.tsx                        [NEW — add via shadcn CLI]
│       └── (all existing components)           (existing)
│
├── hooks/
│   └── useUsageReporter.ts                     [NEW] — Usage reporting hook
│
├── lib/
│   ├── admin-supabase.ts                       [NEW] — Admin Supabase client (basic)
│   ├── admin-supabase-server.ts                [NEW] — Admin Supabase service role client
│   ├── admin-supabase-ssr.ts                   [NEW] — Admin Supabase SSR client (cookies)
│   ├── admin-supabase-browser.ts               [NEW] — Admin Supabase browser client
│   ├── supabase.ts                             (existing — BYOK client, no changes)
│   └── supabase/
│       ├── client.ts                           (existing — BYOK SSR client, no changes)
│       └── server.ts                           (existing — BYOK SSR server, no changes)
│
├── middleware.ts                                [NEW] — Route protection middleware
│
├── settings/
│   ├── settings-manager.ts                     (existing, no changes)
│   └── database-schema.ts                      (existing — BYOK schema, no changes)
│
└── types/
    └── admin.ts                                [NEW] — Admin system types
```

**Total New Files:** ~25
**Modified Files:** 3 (`PricingScene.tsx`, `FinalCTAScene.tsx`, `(dashboard)/layout.tsx`)

---

## Environment Variables Reference

| Variable | Scope | Where Set | Purpose |
|----------|-------|-----------|---------|
| `NEXT_PUBLIC_ADMIN_SUPABASE_URL` | Client + Server | `.env.local` | Admin Supabase project URL |
| `NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY` | Client + Server | `.env.local` | Admin Supabase public/anon key |
| `ADMIN_SUPABASE_SERVICE_KEY` | Server Only | `.env.local` | Admin Supabase service role key (⚠️ never expose client-side) |
| `NEXT_PUBLIC_ADMIN_EMAIL` | Client + Server | `.env.local` | Admin user's email (for display purposes) |

> **Note:** All existing BYOK variables (`SUPABASE_URL`, `SUPABASE_KEY`, `APIFY_API_TOKEN`, etc.) remain in `localStorage` via `settings-manager.ts` — no changes needed.

---

## Risk Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Admin Supabase credentials leaked | Low | Critical | `ADMIN_SUPABASE_SERVICE_KEY` is server-only (no `NEXT_PUBLIC_` prefix). RLS policies restrict anon key access. |
| Invite email link expires (24h default) | Medium | Medium | Document in admin panel. Admin can re-send invite. Supabase allows configuring link expiration. |
| Duplicate waitlist submissions via race condition | Low | Low | UNIQUE index on email column. Supabase returns conflict error → frontend shows "already applied" |
| User gains dashboard access without BYOK configured | Medium | Low | Dashboard shows "Configure Settings" prompt. Non-blocking — user can explore UI but can't run pipeline/voice. |
| Usage reporting fails | Medium | Low | Non-blocking (`catch` in hook). Usage data may lag but doesn't affect user experience. Retry logic can be added. |
| Admin accidentally deletes user | Low | High | Destructive confirmation dialog with "type user email to confirm" pattern. Action logged to audit trail. |
| BYOK Supabase project goes offline | Medium | Medium | Frontend shows descriptive error. Doesn't affect Admin Supabase auth or admin panel. |
| Multiple admin accounts needed later | Low | Low | Current `is_admin()` function checks `app_metadata.role = 'admin'`. Can be set for multiple users via SQL. No code change needed. |
| Supabase Auth email delivery issues | Medium | Medium | Configure custom SMTP in Supabase Dashboard for reliable delivery. Default Supabase SMTP has rate limits. |
| Middleware adds latency to every request | Low | Low | Supabase `getUser()` is fast (~50ms with cached JWT). Middleware is edge-optimized by Next.js. |

---

## Commands Reference

### Install New shadcn/ui Components

```powershell
cd d:\clienthunter-pro\frontend
pnpm dlx shadcn@latest add dialog textarea checkbox
```

### Run Development Server

```powershell
cd d:\clienthunter-pro\frontend
pnpm dev
```

### Type Check

```powershell
cd d:\clienthunter-pro\frontend
pnpm typecheck
```

### Set Admin Role (run in Admin Supabase SQL Editor)

```sql
UPDATE auth.users
SET raw_app_meta_data = raw_app_meta_data || '{"role": "admin"}'::jsonb
WHERE email = 'your-admin@email.com';
```

---

## Open Questions

1. **Admin Email**: What email address should be used for the admin account? This will be set up in Admin Supabase Auth and granted the `admin` role.

2. **Waitlist Confirmation Email**: Should we implement email confirmation on waitlist submission (requires configuring SMTP in Admin Supabase), or is the on-screen confirmation sufficient for Phase 1?

3. **Multi-step Form vs Single Page**: Should the waitlist form be a single scrollable page or a multi-step wizard (Step 1: Contact, Step 2: Business, Step 3: Pain Points)? Multi-step typically has higher completion rates for 8+ field forms.

4. **Rate Limiting**: Should we add rate limiting to the waitlist form to prevent spam? Options:
   - Supabase's built-in rate limiting
   - Client-side throttling (simple, bypassable)
   - Cloudflare Turnstile (invisible CAPTCHA)

5. **Deletion Behavior**: When an admin deletes a user, should the user's waitlist submission also be deleted, or kept for historical records?

6. **Custom SMTP**: Do you have a preferred SMTP provider for the Admin Supabase project? Options: Supabase default (limited), Resend, SendGrid, Mailgun (you already have Mailgun configured for BYOK outbound).

7. **User Self-Service**: Should users be able to delete their own account from the Settings page? Or is this admin-only?
