# Build Plan: Pipeline Migration — PART 1 (Database Changes)

> **Generated**: 2026-05-25 | **Total Tasks**: 2 | **Estimated Effort**: 1 easy + 1 medium

## 📋 Overview

This build plan covers **PART 1** of the Vercel → Python Backend pipeline migration. The goal is to set up the database foundation needed by the new backend pipeline modules: a `templates` table in Supabase storing HTML preview templates, and updating the frontend's schema definition to include it. This must be completed before any backend pipeline code (PART 2) or frontend changes (PART 4) can begin.

**Reference**: [instructions_pipeline_migration.md](file:///d:/clienthunter-pro/docs/instructions_pipeline_migration.md) — Part 1: Database Changes (lines 81–168)

## 🗺️ Run Order

Execute tasks in this exact order:

```
Phase 1 — Database Foundation
  Step 1: TASK-PM-01  (Create Templates Table + Seed Data in Supabase)
  Step 2: TASK-PM-02  (Update database-schema.ts)
```

## 📊 Task Summary

| ID | Task | Area | Difficulty | Depends On |
|----|------|------|------------|------------|
| TASK-PM-01 | Create `templates` Table + Seed Data in Supabase | `DATABASE` | `MEDIUM` | — |
| TASK-PM-02 | Update `database-schema.ts` with Templates Table Definition | `CONFIG` | `EASY` | TASK-PM-01 |

---

## TASK-PM-01: Create Templates Table + Seed Data in Supabase

| | |
|---|---|
| **Area** | `DATABASE` |
| **Difficulty** | `MEDIUM` |
| **Depends On** | None |
| **Status** | ⬜ Not Started |

### Recommended Skills

| Skill | Reason |
|-------|--------|
| **`database-design`** | Schema design for the new `templates` table (UUID primary key, GIN index on array column, RLS policy decisions) |
| **`database-migration`** | Running a SQL migration against a production Supabase PostgreSQL instance |
| **`database-migrations-sql-migrations`** | SQL migration scripting and execution patterns |
| **`firebase`** _(if Supabase plugin applies)_ | Supabase Dashboard interaction guidance |

> **Additional skills that may help:**
> - **`data-engineering-data-pipeline`** — Understanding the data flow from HTML template files into a database table (ETL of template content)
> - **`docs`** — Reading and interpreting the migration spec accurately before executing

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (App Router, Turbopack, pnpm) + FastAPI (Python) + Supabase (PostgreSQL) + LiveKit + Gemini Live
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Backend root**: `d:\clienthunter-pro\Backend\LIvekitAIVoice`
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` (Part 1 — Database Changes, sections 1.1 and seed data) before starting

## Previous Work

This is the FIRST task of the Pipeline Migration — no migration work has been done yet. However, the project already has:

**What already exists:**
- Frontend: Next.js app with dashboard, leads table, pipeline page, voice features, and settings pages
- Backend: FastAPI server with 21+ voice API endpoints, working proxy rewrites (`/voice-api/*`)
- Supabase: Already has tables for `leads`, `appointments`, `call_logs`, `settings`, `error_logs`, `campaigns`, `contact_memory`, `agent_profiles`
- Frontend has 4 HTML template files at `frontend/public/templates/`:
  - `default_template.html` — Generic fallback template
  - `home_decor_template.html` — Home decor business template
  - `interior_designer_template.html` — Interior designer template
  - `real_estate_template.html` — Real estate business template
- Frontend's existing `database-schema.ts` at `frontend/src/settings/database-schema.ts` contains the consolidated schema SQL for all existing tables

**What does NOT exist yet:**
- The `templates` table does NOT exist in Supabase
- The template HTML content is stored as flat files in `frontend/public/templates/`, NOT in the database
- The `database-schema.ts` does NOT include a `templates` table definition
- No `pipeline_runs` table exists yet (that's for later, if not already created)

## Your Task

Set up the database foundation for the pipeline migration by doing TWO things:

### Part A — Create the `templates` Table in Supabase

The backend pipeline needs HTML templates stored in Supabase so both frontend and backend can access them. Currently they live as static files in `frontend/public/templates/`.

**You cannot run SQL from the CLI against Supabase Cloud.** Instead, you must:

1. Read the SQL migration from `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` (section 1.1) and display the FULL SQL to the user
2. Tell the user to:
   - Open their Supabase Dashboard at https://supabase.com/dashboard
   - Navigate to their project (`ktxzrxuwydaahfbalvod`)
   - Go to **SQL Editor** (left sidebar)
   - Click **"New query"**
   - Paste the table creation SQL
   - Click **"Run"**
3. Explain the table schema:
   - `id` (UUID) — Primary key, auto-generated
   - `name` (TEXT) — Human-readable template name (e.g., "Home Decor Template")
   - `business_types` (TEXT[]) — PostgreSQL array of business type strings this template matches (e.g., `{"interior designer", "interior design studio"}`)
   - `html_content` (TEXT) — Full HTML content of the template
   - `is_default` (BOOLEAN) — Whether this is the fallback template when no business type matches
   - `created_at` / `updated_at` (TIMESTAMPTZ) — Timestamps
   - A **GIN index** on `business_types` for efficient array lookups
   - **Row Level Security DISABLED** (intentional for MVP, consistent with other tables)
4. After the user confirms the table is created, verify by telling them to check: Supabase Dashboard → Table Editor — they should see the new `templates` table

### Part B — Seed the Templates Table with 4 Existing Templates

After the table is created, insert the 4 existing HTML templates into it.

**You must:**

1. Read ALL 4 template HTML files from `d:\clienthunter-pro\frontend\public\templates/`:
   - `default_template.html`
   - `home_decor_template.html`
   - `interior_designer_template.html`
   - `real_estate_template.html`
2. For each template, build an INSERT statement with:
   - Proper `name` — descriptive name like "Default Template", "Home Decor Template", etc.
   - Proper `business_types` array — see the mapping below
   - The FULL `html_content` from the file (properly escaped for SQL — single quotes doubled)
   - Correct `is_default` flag

**Business types mapping:**

| Template File | Name | business_types Array | is_default |
|---------------|------|---------------------|------------|
| `default_template.html` | Default Template | `'{}'` (empty — matches nothing, used as fallback) | `true` |
| `home_decor_template.html` | Home Decor Template | `'{"home decor","home decor store","home furnishings","interior decor","interior decorations"}'` | `false` |
| `interior_designer_template.html` | Interior Designer Template | `'{"interior designer","interior design","interior design studio","interior decorator","interior styling"}'` | `false` |
| `real_estate_template.html` | Real Estate Template | `'{"real estate","real estate agent","realtor","realty","property dealer","property agent","housing consultant"}'` | `false` |

3. Display the complete INSERT SQL (all 4 statements) to the user
4. Tell the user to run it in Supabase SQL Editor (same process as Part A)
5. After user confirms, verify by telling them to check: Supabase Dashboard → Table Editor → `templates` → they should see 4 rows

**IMPORTANT**: The HTML content will be very long. You must read each file fully and include the COMPLETE HTML content in the INSERT statement. Do NOT truncate or abbreviate. Properly escape all single quotes in the HTML by doubling them (`'` → `''`).

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` (Part 1) for the exact table schema and seed data format
- [ ] Step 2: Display the `CREATE TABLE` SQL to the user with instructions to run it in Supabase Dashboard → SQL Editor
- [ ] Step 3: Explain the table columns and their purposes
- [ ] Step 4: Wait for user confirmation that the table was created successfully
- [ ] Step 5: Read `d:\clienthunter-pro\frontend\public\templates\default_template.html` — get full HTML content
- [ ] Step 6: Read `d:\clienthunter-pro\frontend\public\templates\home_decor_template.html` — get full HTML content
- [ ] Step 7: Read `d:\clienthunter-pro\frontend\public\templates\interior_designer_template.html` — get full HTML content
- [ ] Step 8: Read `d:\clienthunter-pro\frontend\public\templates\real_estate_template.html` — get full HTML content
- [ ] Step 9: Build 4 INSERT statements with properly escaped HTML content and correct business_types arrays
- [ ] Step 10: Display the complete INSERT SQL to the user with instructions to run it
- [ ] Step 11: Wait for user confirmation that all 4 rows were inserted
- [ ] Step 12: Verify: Supabase Dashboard → Table Editor → `templates` shows 4 rows with correct names and is_default values

## Files to Read First

- `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` — Part 1 (lines 81–168) for table schema and seed SQL format
- `d:\clienthunter-pro\frontend\public\templates\default_template.html` — Default fallback template HTML
- `d:\clienthunter-pro\frontend\public\templates\home_decor_template.html` — Home decor template HTML
- `d:\clienthunter-pro\frontend\public\templates\interior_designer_template.html` — Interior designer template HTML
- `d:\clienthunter-pro\frontend\public\templates\real_estate_template.html` — Real estate template HTML
- `d:\clienthunter-pro\frontend\.env` — Existing Supabase credentials (for reference, project ID `ktxzrxuwydaahfbalvod`)

## Files to Create / Modify

- No files are created or modified in this task — all changes happen in Supabase Dashboard

## Success Criteria

- [ ] **Table exists**: The `templates` table exists in Supabase with columns: `id` (UUID), `name` (TEXT), `business_types` (TEXT[]), `html_content` (TEXT), `is_default` (BOOLEAN), `created_at` (TIMESTAMPTZ), `updated_at` (TIMESTAMPTZ)
- [ ] **GIN index**: `idx_templates_business_types` index exists on the `business_types` column
- [ ] **RLS disabled**: Row Level Security is disabled on the `templates` table
- [ ] **Seed data**: 4 rows exist in the `templates` table:
  - "Default Template" — `is_default = true`, empty `business_types`
  - "Home Decor Template" — `is_default = false`, 5 business type entries
  - "Interior Designer Template" — `is_default = false`, 5 business type entries
  - "Real Estate Template" — `is_default = false`, 7 business type entries
- [ ] **HTML content complete**: Each row's `html_content` contains the full HTML from the corresponding template file (not truncated)
- [ ] **No regressions**: All existing tables and data remain intact

## Rules

- Read `/docs` folder for specifications before implementing
- Use `;` to chain PowerShell commands (not `&&`)
- Do NOT modify any code files in this task — this is database-only
- Do NOT create any Python modules, API endpoints, or frontend components — that's for later tasks
- Do NOT delete the template HTML files from `frontend/public/templates/` — they're still used by the existing frontend pipeline code until migration is complete
- The Supabase project URL is `https://ktxzrxuwydaahfbalvod.supabase.co` (from the existing `.env` file)
- All SQL should be run via Supabase Dashboard → SQL Editor (not CLI)
````

---

## TASK-PM-02: Update `database-schema.ts` with Templates Table Definition

| | |
|---|---|
| **Area** | `CONFIG` |
| **Difficulty** | `EASY` |
| **Depends On** | TASK-PM-01 |
| **Status** | ⬜ Not Started |

### Recommended Skills

| Skill | Reason |
|-------|--------|
| **`frontend-developer`** | Modifying a TypeScript file in the Next.js frontend codebase |
| **`database-design`** | Understanding the SQL schema definition being added |
| **`code-documentation-doc-generate`** | Ensuring the schema definition is properly documented with comments |

> **Additional skills that may help:**
> - **`clean-code`** — Following existing code patterns and style conventions in the file
> - **`codebase-cleanup-refactor-clean`** — Ensuring the addition is consistent with the existing structure of the schema file

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (App Router, Turbopack, pnpm, TypeScript strict) + FastAPI (Python) + Supabase (PostgreSQL)
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` (Part 1, section 1.2) before starting

## Previous Work

**TASK-PM-01 is complete.** Here's what was done:
- The `templates` table has been created in Supabase with columns: `id` (UUID), `name` (TEXT), `business_types` (TEXT[]), `html_content` (TEXT), `is_default` (BOOLEAN), `created_at` (TIMESTAMPTZ), `updated_at` (TIMESTAMPTZ)
- A GIN index `idx_templates_business_types` exists on the `business_types` column
- Row Level Security is disabled (consistent with other tables)
- 4 seed rows have been inserted: Default Template, Home Decor Template, Interior Designer Template, Real Estate Template

## Your Task

Update `d:\clienthunter-pro\frontend\src\settings\database-schema.ts` to include the `templates` table definition inside the `CONSOLIDATED_SCHEMA_SQL` string.

### What to Add

Add the following SQL block inside the `CONSOLIDATED_SCHEMA_SQL` template literal string, after the last existing table definition (likely after the `agent_profiles` table definition, around line 170). Follow the same comment style used by the other table definitions in the file:

```sql
-- ── 4. TEMPLATES TABLE (Preview Pipeline) ──────────────────
CREATE TABLE IF NOT EXISTS templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    business_types TEXT[] NOT NULL DEFAULT '{}',
    html_content TEXT NOT NULL,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_templates_business_types ON templates USING GIN (business_types);
ALTER TABLE templates DISABLE ROW LEVEL SECURITY;
```

### Important Notes

- Read the existing file FIRST to understand the exact structure, comment style, and numbering convention used for other tables
- The section numbering (e.g., "4.") should follow whatever numbering the existing tables use — increment from the last one
- Maintain the exact same formatting pattern: comment header with dashes, `CREATE TABLE IF NOT EXISTS`, then index/RLS statements
- Place it AFTER all existing table definitions but BEFORE the closing of the template literal string
- Do NOT modify any other part of the file

### Coding Conventions

Read the existing file to match its patterns:
- Single quotes, semicolons, trailing commas (es5) — see `d:\clienthunter-pro\frontend\.prettierrc`
- TypeScript strict mode is ON
- Follow the existing comment style and indentation exactly

## Detailed TODO

- [ ] Step 1: Read `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` Part 1, section 1.2 for the exact SQL to add
- [ ] Step 2: Read `d:\clienthunter-pro\frontend\src\settings\database-schema.ts` to understand the current structure, comment style, and where to insert the new table
- [ ] Step 3: Read `d:\clienthunter-pro\frontend\.prettierrc` for formatting rules
- [ ] Step 4: Add the `templates` table SQL block to `CONSOLIDATED_SCHEMA_SQL` after the last existing table definition
- [ ] Step 5: Run `cd d:\clienthunter-pro\frontend; pnpm typecheck` to verify no TypeScript errors
- [ ] Step 6: Run `cd d:\clienthunter-pro\frontend; pnpm lint` to verify no lint errors

## Files to Read First

- `d:\clienthunter-pro\docs\instructions_pipeline_migration.md` — Part 1, section 1.2 (the exact SQL to add)
- `d:\clienthunter-pro\frontend\src\settings\database-schema.ts` — Current schema file (understand structure, find insertion point)
- `d:\clienthunter-pro\frontend\.prettierrc` — Formatting rules

## Files to Create / Modify

- `d:\clienthunter-pro\frontend\src\settings\database-schema.ts` — **MODIFY**: Add `templates` table definition to `CONSOLIDATED_SCHEMA_SQL`

## Success Criteria

- [ ] The `CONSOLIDATED_SCHEMA_SQL` string in `database-schema.ts` now includes the `templates` table definition with all 7 columns
- [ ] The GIN index creation (`idx_templates_business_types`) is included
- [ ] The `ALTER TABLE templates DISABLE ROW LEVEL SECURITY` statement is included
- [ ] The comment style matches the existing table definitions in the file
- [ ] `pnpm typecheck` passes with zero errors
- [ ] `pnpm lint` passes with zero errors
- [ ] No other parts of the file were modified

## Rules

- Follow the design system in `DESIGN_SYSTEM.md` if it exists
- Read `/docs` folder for specifications before implementing
- Use `;` to chain PowerShell commands (not `&&`)
- Do NOT modify any other files — only `database-schema.ts`
- Do NOT change existing table definitions
- Match the existing code style exactly
````

---

## 🧩 Skills Summary for PART 1

Below is a consolidated view of the skills recommended for PART 1 tasks, organized by relevance:

### Primary Skills (Directly Required)

| Skill | Used In | Purpose |
|-------|---------|---------|
| `database-design` | TASK-PM-01, TASK-PM-02 | Schema design, column types, GIN indexes, PostgreSQL arrays |
| `database-migration` | TASK-PM-01 | Running SQL migrations against Supabase |
| `database-migrations-sql-migrations` | TASK-PM-01 | SQL migration scripting patterns |
| `frontend-developer` | TASK-PM-02 | Modifying TypeScript files in the Next.js codebase |

### Supporting Skills (Helpful but not strictly required)

| Skill | Used In | Purpose |
|-------|---------|---------|
| `clean-code` | TASK-PM-02 | Following existing code patterns and style conventions |
| `code-documentation-doc-generate` | TASK-PM-02 | Adding properly documented schema SQL with comments |
| `data-engineering-data-pipeline` | TASK-PM-01 | Understanding the ETL flow from HTML files to database |
| `docs` | Both tasks | Reading and interpreting migration spec documents |

### Skills NOT Currently Installed That Would Help

| Skill | Would Help With |
|-------|----------------|
| **Supabase-specific skill** | Direct guidance on Supabase Dashboard SQL Editor workflows, GIN index creation for PostgreSQL arrays, and RLS policy management. Currently, the `firebase` plugin is the closest but doesn't cover Supabase. |
| **PostgreSQL array operations** | The `business_types TEXT[]` column uses PostgreSQL-specific array syntax and `ANY()` operator matching — a PostgreSQL expert skill would help with complex array queries. |

---

> [!NOTE]
> **This file covers PART 1 only** (Database Changes). Prompts for Parts 2–6 (Python Pipeline Modules, FastAPI Endpoints, Frontend Changes, Cleanup, and Deployment/Verification) will be created in separate files.
