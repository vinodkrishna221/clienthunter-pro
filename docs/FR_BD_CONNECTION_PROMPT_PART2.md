# Build Plan: Backend ↔ Frontend Connection — Part 2

> **Generated**: 2026-05-17 | **Total Tasks**: 10 | **Part 2 Scope**: Tasks 6 to 10

This file continues the backend-frontend integration build prompts for ClientHunter Pro. Part 1 containing Phase 1 foundations and the first few voice screens is located in [FR_BD_CONNECTION_PROMPT.md](file:///d:/clienthunter-pro/docs/FR_BD_CONNECTION_PROMPT.md).

---

## TASK-06: Campaigns Pages (List + Details)

| | |
|---|---|
| **Area** | `FRONTEND` |
| **Difficulty** | `HARD` |
| **Depends On** | TASK-02 (Agent profiles dropdown fetches from API; shows empty if TASK-07 not yet done) |
| **Status** | ⬜ Not Started |

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (App Router, Turbopack, pnpm), TypeScript strict, Tailwind CSS v4, shadcn/ui (New York style, zinc base)
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Design**: Dark industrial command-center theme — deep slate backgrounds, amber primary (`hsl(36 100% 50%)`), radar green accent (`hsl(140 60% 45%)`), Orbitron display font, JetBrains Mono body font, uppercase headings, tracking-wider/widest, subtle grid background pattern
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions.md` (Part 4 sections 4.1, 4.3)

## Previous Work

**TASK-01 to TASK-05 completed**: Proxy rewrite routing, unified API client, sidebar updates, Voice Dashboard (`/voice`), Call Logs (`/voice/calls`), Appointments (`/voice/appointments`), and CRM (`/voice/crm`) are all completely built and operational.

All files compile and pass strict lint/typecheck.

## Your Task

Create the outbound AI calling **Campaigns system** by building two distinct pages: the Campaigns list page at `/voice/campaigns` and the Campaign detail page at `/voice/campaigns/[id]`.

---

### Part A — Create Campaigns List Page (`/voice/campaigns/page.tsx`)

This screen displays all existing outbound calling campaigns and hosts the form to create new campaigns.

**Features & Layout:**
1. **Header Section**:
   - Title: `OUTBOUND CAMPAIGNS` in `font-display text-3xl font-bold tracking-wider text-foreground`
   - Subtitle: `AUTOMATED AI VOICE OUTREACH SCHEDULERS` in `font-mono text-xs tracking-wide text-muted-foreground`
   - Action: "Create Campaign" button (opens a modal/dialog).
2. **Campaign Cards Grid**:
   - Grid layout (`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4`).
   - Cards render:
     - Name (bold uppercase display)
     - Status Badge:
       - `active`: Green pulsing indicator
       - `paused`: Amber static border
       - `completed`: Muted Slate badge
     - Total contacts size (parsed from `contacts_json`)
     - Progress Bar: Calculate percentage as `Math.round(((campaign.total_dispatched + campaign.total_failed) / JSON.parse(campaign.contacts_json).length) * 100)`. Render as:
        ```tsx
        <div className="w-full bg-muted h-1.5 rounded overflow-hidden">
          <div className="bg-accent h-full transition-all" style={{ width: `${percentage}%` }} />
        </div>
        <span className="font-mono text-[10px] text-muted-foreground">{percentage}% complete</span>
        ```
        Guard against division by zero when contacts list is empty.
     - Details button (links to `/voice/campaigns/[id]`).
     - Delete action triggers `deleteCampaign(id)` with a browser `confirm()` dialog: "Delete campaign [NAME]? This will also cancel any scheduled future runs." On success, remove the card from local state and show a sonner toast.
3. **"Create Campaign" Dialog Form**:
   - Form Fields:
     - **Campaign Name**: Text input
     - **System Prompt**: Textarea override (optional, falls back to default system prompt)
     - **Agent Profile**: Dropdown selector fetching options from `getAgentProfiles()` API. If the API returns an empty array (TASK-07 not yet built), render the dropdown with a single disabled placeholder option: "No profiles — using system defaults". The field should be optional; submitting with no profile selected sends `agent_profile_id: undefined`.
     - **Schedule Type**: Select (`once`, `daily`, `weekdays`)
     - **Schedule Time**: Text input formatted as `HH:MM` (default `09:00`)
     - **Call Delay**: Number input for seconds gap between calls (default `3`)
     - **Contacts Paste**: A large textarea where users paste contact details.
       - Support parsing formats: CSV (e.g. `phone,name,business_name`) OR lines of raw phone numbers (`+919876543210`).
       - **Parsing Example**:
          Input pasted by user:
          ```
          +919876543210,Raj Kumar,Sunrise HVAC
          +918765432109,Priya Sharma,CloudTech Solutions
          ```
          Parsed output sent to API:
          ```json
          [
            { "phone": "+919876543210", "lead_name": "Raj Kumar", "business_name": "Sunrise HVAC" },
            { "phone": "+918765432109", "lead_name": "Priya Sharma", "business_name": "CloudTech Solutions" }
          ]
          ```
          If only phone numbers are pasted (one per line), set `lead_name` to `"there"` and `business_name` to `"our company"` (matching backend defaults).
       - Validate each phone starts with `+` and contains 10-15 digits. On validation failure:
          - Highlight the invalid line numbers in red below the textarea.
          - Disable the Submit button.
          - Show inline error: "Lines 3, 7 contain invalid phone numbers. All phones must be E.164 format (+919876543210)."
   - Submission:
     - Formats parsed text into a JSON contacts array: `[{ phone: "+91...", lead_name: "Name" }]`.
     - Calls `createCampaign(data)`.
     - Handles loading/disabled states, shows success toast notifications via `sonner`, refetches the list, and shuts the modal.

---

### Part B — Create Campaign Details Page (`/voice/campaigns/[id]/page.tsx`)

> **Route Parameter**: This is a Next.js dynamic route. Extract the campaign ID using:
> ```typescript
> 'use client';
> import { useParams } from 'next/navigation';
> // Inside component:
> const { id } = useParams<{ id: string }>();
> ```
> Then call the API: fetch the campaign from the campaigns list or use the ID to filter.
> **Note**: There is no dedicated `GET /api/campaigns/{id}` endpoint. Fetch all campaigns via `getCampaigns()` and find by ID client-side: `campaigns.find(c => c.id === id)`.

This page provides campaign telemetry, direct execution controls, and real-time contact dispatch states.

**Features & Layout:**
1. **Header Navigation & Info**:
   - Breadcrumb navigation: `CAMPAIGNS / [CAMPAIGN_NAME]`
   - Displays campaign properties: Created date, schedule type/time, system prompt block, selected voice agent profile.
2. **Campaign Control Center Panel**:
   - Outlined controls displaying the campaign's current active status.
   - **"Run Now" Button**:
     - Action: Hits `runCampaignNow(id)`.
     - Behavior: Dispatches the asynchronous backend task making parallel voice calls. Shows a launching toast notification.
   - **"Pause / Resume" Button**:
     - Toggles current status via `updateCampaignStatus(id, newStatus)`.
     - Shows dynamic action buttons.
3. **Contact Telemetry Table**:
    - Renders the parsed list of contacts uploaded inside the campaign.
    - Columns: Name, Phone, Business.
    - **Note**: Individual contact call status is NOT tracked in the campaign schema. The `contacts_json` stores input data only. Display all contacts as a static table. Use `total_dispatched` and `total_failed` from the campaign object to show aggregate progress only — do NOT try to show per-contact status indicators.
4. **Summary Metrics Panel**:
   - Stats grid showing: Contacts Size, Dispatched Success, Dispatched Failed.

### Design Aesthetics
- Keep consistent with Next.js shadcn/ui command-center guidelines.
- Progress bars built with HTML container grids (`w-full bg-muted h-1 rounded overflow-hidden` -> `<div className="bg-accent h-full" style={{ width: percentage }} />`).

## Detailed TODO

- [ ] Step 1: Create folders `d:\clienthunter-pro\frontend\src\app\voice\campaigns` and `d:\clienthunter-pro\frontend\src\app\voice\campaigns\[id]` if they do not exist.
- [ ] Step 2: Implement `/voice/campaigns/page.tsx` detailing list rendering, csv text parsing validations, and Agent Profiles fetch selectors.
- [ ] Step 3: Implement `/voice/campaigns/[id]/page.tsx` displaying run campaign controls and contacts dispatch table arrays.
- [ ] Step 4: Run typescript compilation verification (`pnpm typecheck`) inside `frontend/`.
- [ ] Step 5: Verify Tailwind styling and strict lints (`pnpm lint`).
- [ ] Step 6: Test campaign status edits, and trigger launches hitting backend rewrites `/voice-api/campaigns/{id}/run` cleanly.

## Files to Read First

- `d:\clienthunter-pro\frontend\src\lib\voice-api.ts` — Voice API interfaces (`Campaign`, `CreateCampaignRequest`, `AgentProfile`) and endpoints.
- `d:\clienthunter-pro\docs\instructions.md` — Reference integration manual.

## Files to Create

- `d:\clienthunter-pro\frontend\src\app\voice\campaigns/page.tsx` — Campaigns list.
- `d:\clienthunter-pro\frontend\src\app\voice\campaigns/[id]/page.tsx` — Campaign details.

## Success Criteria

- [ ] Navigating to `/voice/campaigns` lists campaigns with accurate progression bars.
- [ ] Paste parsing successfully turns CSV phone registers into clean JSON arrays.
- [ ] Creating campaign correctly handles default agent profiles.
- [ ] Campaign details page renders full configurations.
- [ ] "Run Now" triggers outbound agent dispatches and shows success visual cues.
- [ ] "Pause/Resume" updates backend campaign schedules.
- [ ] App compiles without compilation failures.

## Rules

- Strictly enforce TypeScript typing structures.
- Use pure inline styled progress counters and standard shadcn UI components.
````

---

## TASK-07: Agent Profiles Page

| | |
|---|---|
| **Area** | `FRONTEND` |
| **Difficulty** | `MEDIUM` |
| **Depends On** | TASK-02 |
| **Status** | ⬜ Not Started |

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (App Router, Turbopack, pnpm), TypeScript strict, Tailwind CSS v4, shadcn/ui (New York style, zinc base)
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Design**: Dark industrial command-center theme — deep slate backgrounds, amber primary (`hsl(36 100% 50%)`), radar green accent (`hsl(140 60% 45%)`), Orbitron display font, JetBrains Mono body font, uppercase headings, tracking-wider/widest, subtle grid background pattern
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions.md` (Part 4 sections 4.1, 4.3)

## Previous Work

**TASK-01 to TASK-06 completed**: Unified API client layers, rewritten proxy, voice dashboard, call logs editor, scheduled appointments cancellation grid, CRM contact histories accordion lazy-loader, and Outbound Campaigns controllers are fully integrated.

All files compile and pass strict lint/typecheck.

## Your Task

Create the **Agent Profiles page** at `/voice/agents`. This screen allows administrators to register, modify, delete, and designate standard "Agent Personas" (voice choice, live Gemini modeling parameter, base system prompt, and custom tool access integrations).

---

### File to Create: `d:\clienthunter-pro\frontend\src\app\voice\agents\page.tsx`

This page is a control panel displaying custom voice personas as interactive cards with full CRUD interfaces.

**Features & Layout:**
1. **Header Section**:
   - Title: `AGENT PROFILES` in `font-display text-3xl font-bold tracking-wider text-foreground`
   - Subtitle: `MANAGE CUSTOM VOICE PERSONAS & CORE BEHAVIOR RULES` in `font-mono text-xs tracking-wide text-muted-foreground`
   - Action: "Create Persona" button (opens a modal/dialog).
2. **Personas Cards Grid**:
   - Grid layout (`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4`).
   - Cards display:
     - Name (bold uppercase)
     - Voice & Model highlighted in a small monospace box (e.g. `Aoede (TTS) / gemini-3.1-flash-live-preview`).
     - Default Badge: If `agent.is_default === 1`, renders a radar green badge: `[ DEFAULT PERSONA ]`.
     - System prompt excerpt (truncated with ellipsis if over 120 chars).
     - Tools Badge list: Badges parsing the stringified `enabled_tools` array (e.g. shows `[ transfer_call ]`, `[ cal_booking ]` if enabled).
     - Actions:
        - **"Set Default" Button**: (Hidden or disabled if already default). Calls `setDefaultProfile(agent.id)`. After `setDefaultProfile(agent.id)` succeeds, refetch the full list with `getAgentProfiles()` to update ALL cards (the previously-default card should lose its badge, and the new one should gain it). Do NOT try to update local state manually — refetch to stay in sync with backend. Alerts success with a custom `sonner` toast.
       - **"Edit" Button**: Opens the Dialog pre-loaded with current values.
        - **"Delete" Button**: If `agent.is_default === 1`, render the button as disabled with `opacity-50 cursor-not-allowed` and a tooltip: "Cannot delete the active default profile. Set another profile as default first." Otherwise, show a `confirm()` dialog before calling `deleteAgentProfile(agent.id)`.
3. **"Persona Form" Dialog Modal (Shared for Create & Edit)**:

   > **Modal State Pattern**: Use a single state variable to control the dialog:
   > ```typescript
   > const [editingProfile, setEditingProfile] = useState<AgentProfile | null>(null);
   > const [isDialogOpen, setIsDialogOpen] = useState(false);
   > ```
   > - "Create Persona" button: sets `editingProfile = null`, opens dialog.
   > - "Edit" button on card: sets `editingProfile = profile`, opens dialog.
   > - Inside the dialog, check `editingProfile` to decide: if null → create mode (call `createAgentProfile`), if set → edit mode (call `updateAgentProfile`).

   - Form Fields:
     - **Profile Name**: Text input (e.g. `Admissions Desk Assistant`)
      - **Voice Select**: Dropdown selector with options:
        - `Aoede`, `Charon`, `Fenrir`, `Kore`, `Puck` (Gemini standard voices).
      - **Live Model**: Select dropdown matching standard Live models:
        - `gemini-3.1-flash-live-preview` (Fastest, default)
        - `gemini-3.1-pro-live-preview` (Advanced reasoning)

      > **Hardcoded Options**: These voice and model lists are static constants — they do NOT come from a backend API. Define them as typed arrays at the top of the file:
      > ```typescript
      > const GEMINI_VOICES = ['Aoede', 'Charon', 'Fenrir', 'Kore', 'Puck'] as const;
      > const GEMINI_MODELS = [
      >   { value: 'gemini-3.1-flash-live-preview', label: 'Flash (Fastest)' },
      >   { value: 'gemini-3.1-pro-live-preview', label: 'Pro (Advanced)' },
      > ] as const;
      > ```

     - **System Instructions**: Large textarea for personality commands, guardrails, and behavioral parameters.
     - **Enabled Tools**: Checklist toggles to map tools:
       - `transfer_call`: Allows call forward hand-offs.
       - `book_appointment`: Connects calendar tools.
     - **System Default Checkbox**: Sets profile as system default on save.
   - Triggers:
     - For creation: calls `createAgentProfile(data)`.
     - For edits: calls `updateAgentProfile(id, data)`.
     - Handles spinners, validation, custom `sonner` notifications, list refetching, and auto-modal closure.

4. **Loading & Fallback States**:
   - Pulses clean grid card skeletons when fetching.
   - Empty banner: "No voice personas registered yet. Outbound calls will fall back to system settings default rules."

### Design Aesthetics
- Custom badges for tools: Dark blue/gray outline (`bg-primary/5 text-primary/80 border border-primary/10`).
- Textarea prompts in code block fonts: `font-mono text-xs bg-muted/30 border-border/40`.

## Detailed TODO

- [ ] Step 1: Create the directory `d:\clienthunter-pro\frontend\src\app\voice\agents` if it doesn't exist.
- [ ] Step 2: Implement `/voice/agents/page.tsx` specifying list mappings and CRUD form state parameters.
- [ ] Step 3: Implement `setDefaultProfile` handles with Sonner toasts.
- [ ] Step 4: Map enabled tool checkboxes into a JSON string: if `transfer_call` and `book_appointment` are checked, submit `enabled_tools: '["transfer_call","book_appointment"]'`. The backend stores this as a TEXT column. When loading for edit, parse it back: `JSON.parse(profile.enabled_tools || '[]') as string[]`.
- [ ] Step 5: Validate typescript types in frontend (`pnpm typecheck`).
- [ ] Step 6: Validate standard formatting constraints (`pnpm lint`).
- [ ] Step 7: Verify creation/edit updates show instantly in dropdown configurations.

## Files to Read First

- `d:\clienthunter-pro\frontend\src\lib\voice-api.ts` — Voice API interfaces (`AgentProfile`) and endpoints.
- `d:\clienthunter-pro\docs\instructions.md` — Reference integration manual.

## Files to Create

- `d:\clienthunter-pro\frontend\src\app\voice\agents/page.tsx` — Agent Profiles panel.

## Success Criteria

- [ ] Navigating to `/voice/agents` displays custom voice persona panels.
- [ ] Direct triggers to designate default profiles execute seamlessly with green badges.
- [ ] Persona modals permit standard creates, updates, and clean cancellations.
- [ ] Enabled tools checkboxes compile lists cleanly to database.
- [ ] Form validations prevent deleting the active default profile.
- [ ] App compiles without compilation errors.

## Rules

- No external libraries beyond standard Tailwind & existing project imports.
- Maintain high-quality strict typing structures.
````

---

## TASK-08: System Prompt Editor Page

| | |
|---|---|
| **Area** | `FRONTEND` |
| **Difficulty** | `EASY` |
| **Depends On** | TASK-02 |
| **Status** | ⬜ Not Started |

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (App Router, Turbopack, pnpm), TypeScript strict, Tailwind CSS v4, shadcn/ui (New York style, zinc base)
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Design**: Dark industrial command-center theme — deep slate backgrounds, amber primary (`hsl(36 100% 50%)`), radar green accent (`hsl(140 60% 45%)`), Orbitron display font, JetBrains Mono body font, uppercase headings, tracking-wider/widest, subtle grid background pattern
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions.md` (Part 4 sections 4.1, 4.3)

## Previous Work

**TASK-01 to TASK-07 completed**: Rewrite proxy integration, API client setup, Voice Dashboard, Call Logs table, scheduled Appointments grid, CRM Accordion lazy loader, Outbound Campaigns manager, and Agent Profiles CRUD are all fully completed and tested.

All files compile and pass strict lint/typecheck.

## Your Task

Create the **System Prompt Editor page** at `/voice/prompt`. This screen allows administrators to modify the global default system prompt that controls voice agent behavior, conversation rules, and objective constraints.

---

### File to Create: `d:\clienthunter-pro\frontend\src\app\voice\prompt\page.tsx`

This page is a workspace screen featuring a split layout: the main editor on the left and a quick guide context helper on the right.

**Features & Layout:**
1. **Header Section**:
   - Title: `SYSTEM PROMPT` in `font-display text-3xl font-bold tracking-wider text-foreground`
   - Subtitle: `GLOBAL CONVERSATIONAL AGENT INSTRUCTIONS & OBJECTIVES` in `font-mono text-xs tracking-wide text-muted-foreground`
   - Custom Override Badge: Based on the `is_custom` boolean from `getPrompt()`:
      - If true: `[ CUSTOM OVERRIDE ACTIVE ]` in amber border styling.
      - If false: `[ FACTORY DEFAULT ACTIVE ]` in muted slate border styling.

   > **API Response Shape** from `GET /voice-api/prompt`:
   > ```json
   > { "prompt": "You are an AI sales agent...", "is_custom": true }
   > ```
   > - `is_custom: true` means a user has saved a custom prompt.
   > - `is_custom: false` means the backend is using the factory default from `prompts.py`.
   > - `resetPrompt()` returns: `{ "status": "reset", "prompt": "<the factory default text>" }` — use the returned `prompt` value to update the textarea.

2. **Double-Column Workspace Grid**:
   - Left Column (Editor - 2/3 width):
     - Large Textarea with monospace font, displaying the prompt content retrieved from `getPrompt()`.
     - Controls:
       - **"Save Configuration" Button**: Calls `savePrompt(currentText)` with loading indicators. Shows success toast on save.
        - **"Restore Factory Default" Button**: Opens a shadcn `AlertDialog` (NOT browser `confirm()`) with destructive styling:
          - Title: "RESTORE FACTORY DEFAULT?"
          - Description: "This will erase your custom prompt and revert to the original system instructions."
          - Actions: "Cancel" (outline) + "Restore Default" (destructive red).
          - On confirm: call `resetPrompt()`. The response includes `{ prompt: "..." }` — set the textarea value to `response.prompt` and update the badge to `[ FACTORY DEFAULT ACTIVE ]`.
        - **Character Counter**: Below the textarea, render: `<span className="font-mono text-[10px] text-muted-foreground">{promptText.length.toLocaleString()} characters</span>`. Update on every keystroke via the textarea's `onChange`.
   - Right Column (Instruction Guide & Tags Index - 1/3 width):
     - Renders a clean styled panel detailing active macro tags the backend parser extracts.
      - **Injectable Tags** (display-only reference — these are NOT clickable insert buttons, they're documentation showing what the backend substitutes at runtime):
        - `[lead_name]` — Replaced with the lead's name during the call.
        - `[business_name]` — Replaced with the scraped business name.
        - `[service_type]` — Replaced with the targeted service type (e.g., "HVAC maintenance").
        Render each as a monospace code badge: `<code className="bg-muted px-2 py-0.5 rounded text-xs font-mono">[lead_name]</code>` with a short description beside it.
     - **Behavioral Directives Tip Card**:
       - Guides developers to outline conversational stages: greeting, qualifying business needs, pitch offer, addressing booking dates, executing calendar tools, and concluding politely.
3. **Loading & Error states**:
   - Full page loading overlay or styled textarea spinner while fetching parameters.
   - Graceful fallback alert banner on API fail.

### Design Aesthetics
- Textarea styling: `font-mono text-sm leading-relaxed bg-black/40 border border-border/40 focus:border-accent/80 p-4 rounded h-[580px] resize-none`.
- Helper guides: `<Card className="bg-card/30 border-border/30 h-[580px] p-6 overflow-y-auto">` with clean headings and border dividers.

## Detailed TODO

- [ ] Step 1: Create the directory `d:\clienthunter-pro\frontend\src\app\voice\prompt` if it doesn't exist.
- [ ] Step 2: Implement `/voice/prompt/page.tsx` loading default values on load from `/voice-api/prompt`.
- [ ] Step 3: Implement character counters and toggle custom override status badges.
- [ ] Step 4: Add reset prompts handles, ensuring confirm triggers to avoid accidental default restores.
- [ ] Step 5: Test TypeScript compiling inside the frontend root (`pnpm typecheck`).
- [ ] Step 6: Validate strict lint formatting constraints (`pnpm lint`).
- [ ] Step 7: Verify updates are successfully propagated to outbound call dispatches.

## Files to Read First

- `d:\clienthunter-pro\frontend\src\lib\voice-api.ts` — API endpoints `getPrompt`, `savePrompt`, `resetPrompt`.
- `d:\clienthunter-pro\docs\instructions.md` — Reference integration manual.

## Files to Create

- `d:\clienthunter-pro\frontend\src\app\voice\prompt/page.tsx` — Global Prompt Editor.

## Success Criteria

- [ ] Navigating to `/voice/prompt` pulls the active backend system prompt correctly.
- [ ] Editing the prompt text, character counting, and override badges update correctly.
- [ ] "Save Configuration" commits the prompt to the backend and triggers a success toast.
- [ ] "Restore Factory Default" triggers a confirmation modal and successfully resets the text block on approval.
- [ ] App compiles without compilation errors.

## Rules

- No external libraries beyond standard Tailwind & existing project imports.
- Maintain high-quality strict typing structures.
````

---

## TASK-09: System Logs Viewer Page

| | |
|---|---|
| **Area** | `FRONTEND` |
| **Difficulty** | `MEDIUM` |
| **Depends On** | TASK-02 |
| **Status** | ⬜ Not Started |

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (App Router, Turbopack, pnpm), TypeScript strict, Tailwind CSS v4, shadcn/ui (New York style, zinc base)
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Design**: Dark industrial command-center theme — deep slate backgrounds, amber primary (`hsl(36 100% 50%)`), radar green accent (`hsl(140 60% 45%)`), Orbitron display font, JetBrains Mono body font, uppercase headings, tracking-wider/widest, subtle grid background pattern
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions.md` (Part 4 sections 4.1, 4.3)

## Previous Work

**TASK-01 to TASK-08 completed**: Database setup, proxy re-routing, stats hook client layer, Voice Dashboard, Call Logs timeline, Appointment bookings cancellation table, CRM lead histories lazy loader, Campaigns progress tracker, Agent Profiles custom personae CRUD, and System Prompt editors are all fully built and operational.

All files compile and pass strict lint/typecheck.

## Your Task

Create the **System Logs page** at `/voice/logs`. This screen displays real-time telemetry, server requests, and Agent worker console logs, providing a command-center interface to diagnose calling errors or tool invocation sequences.

---

### File to Create: `d:\clienthunter-pro\frontend\src\app\voice\logs/page.tsx`

This page is a command-center console viewer that pulls logs directly from the shared error/system log tables.

**Features & Layout:**
1. **Header Section**:
   - Title: `SYSTEM TELEMETRY LOGS` in `font-display text-3xl font-bold tracking-wider text-foreground`
   - Subtitle: `REAL-TIME PROCESS METRICS & ERROR TELEMETRY` in `font-mono text-xs tracking-wide text-muted-foreground`
2. **Filters & Actions Toolbar Panel**:
   - Outlined filter panel:
     - **Level Selector**: Dropdown selection filtering logs by Severity (ALL, `INFO`, `WARNING`, `ERROR`, `DEBUG`). Defaults to ALL.
     - **Source Selector**: Dropdown selection filtering by component origin (ALL, `server`, `agent`, `db`, `livekit`). Defaults to ALL.
     - **Limit Selector**: Dropdown filtering standard log sizes (e.g. `50`, `100`, `200`, `500` entries). Defaults to `200`.
     - **Client Search**: Text input search filtering log message texts client-side.

     > **Filtering Architecture**:
     > - **Level, Source, Limit** → These are **server-side** filters. Changing any of them triggers a new API call: `getLogs(limit, level, source)`. The backend filters at the database level.
     > - **Client Search** → This is **client-side only**. It filters the already-fetched logs array using `logs.filter(log => log.message.toLowerCase().includes(searchTerm.toLowerCase()))`. No API call is made.
     >
     > Use `useEffect` to refetch when server-side filters change:
     > ```typescript
     > useEffect(() => {
     >   fetchLogs();
     > }, [level, source, limit]); // Server filters trigger refetch
     > ```

     - **"Refresh Console" Button**: Reloads the log registers immediately by triggering `getLogs()`.
     - **"Clear All Logs" Button**: Styled with `variant="destructive"` (red). On click, show a shadcn `AlertDialog`:
       - Title: "CLEAR ALL SYSTEM LOGS?"
       - Description: "This permanently deletes all telemetry records. This action cannot be undone."
       - Actions: "Cancel" + "Clear All" (destructive).
       - On confirm: call `clearLogs()`, set local logs state to `[]`, show sonner toast: "System logs cleared successfully."
3. **Console Telemetry Terminal**:
   - A scrollable terminal-style grid/table showing all filtered logs.
   - Rows contain:
     - Monospace timestamp (e.g., `12:45:01.321`)

        > The backend `timestamp` field is a full ISO string like `"2026-05-17T12:45:01.321Z"`. Parse and format for display:
        > ```typescript
        > const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', {
        >   hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit'
        > });
        > ```

     - Monospace level tag styled dynamically:
       - `ERROR`: Red indicator (`text-red-500 font-bold`)
       - `WARNING`: Yellow indicator (`text-yellow-500 font-bold`)
       - `INFO`: Slate indicator (`text-slate-400`)
       - `DEBUG`: Purple indicator (`text-purple-400`)
     - Monospace Source tag: e.g. `[agent]`, `[server]`.
     - Monospace Message text: The raw description of the event.
     - Expandable detail toggle: If `log.detail` is present (like full JSON error trace stacks), shows a small dropdown chevron. Clicking the row expands a code-block box formatting the detail trace text.

        > **Expand/Collapse Pattern**: Track expanded row IDs in a `Set`:
        > ```typescript
        > const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
        > const toggleExpand = (id: string) => {
        >   setExpandedIds(prev => {
        >     const next = new Set(prev);
        >     next.has(id) ? next.delete(id) : next.add(id);
        >     return next;
        >   });
        > };
        > ```
        > Only render the detail `<pre>` block when `expandedIds.has(log.id)`.

4. **Loading & Empty states**:
   - Skeleton grid layout.
   - Empty banner: "Console telemetry empty. Trigger calls to record network/worker process events."

### Design Aesthetics
- Console block: Styled as an authentic hacker terminal using `<div className="font-mono text-xs bg-black/80 border border-border/40 text-green-400 p-4 h-[600px] overflow-y-auto rounded-md">` (use standard CSS `overflow-y: auto` — do NOT rely on `scrollbar-thin` as it requires an extra Tailwind plugin; if you want thin scrollbars, add a small custom CSS class using `::-webkit-scrollbar` selectors)
- Expandable detail panels: `<pre className="bg-muted/80 text-foreground border-t border-border/20 p-3 mt-2 rounded overflow-x-auto text-[10px] leading-relaxed">`

## Detailed TODO

- [ ] Step 1: Create the directory `d:\clienthunter-pro\frontend\src\app\voice\logs` if it doesn't exist.
- [ ] Step 2: Implement `/voice/logs/page.tsx` handling endpoint fetches with query selectors.
- [ ] Step 3: Connect Level/Source dropdown filters to trigger query updates dynamically.
- [ ] Step 4: Add collapsible chevrons to safely map and render JSON log traceback details.
- [ ] Step 5: Implement clean search fields with case-insensitive sub-string filters.
- [ ] Step 6: Validate TypeScript compliance in frontend root (`pnpm typecheck`).
- [ ] Step 7: Check formatting rules (`pnpm lint`).

## Files to Read First

- `d:\clienthunter-pro\frontend\src\lib\voice-api.ts` — API endpoints `getLogs`, `clearLogs`, and interfaces.
- `d:\clienthunter-pro\docs\instructions.md` — Reference integration manual.

## Files to Create

- `d:\clienthunter-pro\frontend\src\app\voice\logs/page.tsx` — Telemetry Logs page.

## Success Criteria

- [ ] Navigating to `/voice/logs` pulls and displays error/system logs in a monospace terminal.
- [ ] Changing Level or Source dropdown triggers backend filter updates automatically.
- [ ] Message searches correctly subset logs in real time.
- [ ] Detail chevrons cleanly toggle long backend stacktraces.
- [ ] Clear logs button triggers confirm warnings and flushes all states with a toast.
- [ ] App compiles without type issues.

## Rules

- Do NOT use heavy custom terminal simulation packages; construct standard styled grids/tables in Tailwind.
- Enforce strict typing parameters on response mappings.
````

---

## TASK-10: Existing Pages Extensions (Click-to-Call + Voice Settings Tab)

| | |
|---|---|
| **Area** | `FRONTEND` |
| **Difficulty** | `MEDIUM` |
| **Depends On** | TASK-01, TASK-02 |
| **Status** | ⬜ Not Started |

### Prompt

> Copy-paste everything inside this block into a new conversation.

````
## Project Context

- **Project**: ClientHunter Pro at `d:\clienthunter-pro`
- **Stack**: Next.js 15 (App Router, Turbopack, pnpm), TypeScript strict, Tailwind CSS v4, shadcn/ui (New York style, zinc base)
- **Frontend root**: `d:\clienthunter-pro\frontend`
- **Design**: Dark industrial command-center theme — deep slate backgrounds, amber primary (`hsl(36 100% 50%)`), radar green accent (`hsl(140 60% 45%)`), Orbitron display font, JetBrains Mono body font, uppercase headings, tracking-wider/widest, subtle grid background pattern
- **Relevant docs**: Read `d:\clienthunter-pro\docs\instructions.md` (Part 4 sections 4.1, 4.3, 4.5, 4.6)

## Previous Work

**TASK-01 to TASK-09 completed**: Database configurations, backend proxies, system dashboards, call schedules, calendars, Accordion contact history lazy-loaders, outbound Campaign orchestrators, voice Agent custom persona grids, global System Prompts, and scrollable terminal system log panels are all fully implemented.

All files compile and pass strict lint/typecheck.

## Your Task

Extend the existing **Leads Page** and the **Settings Page** to integrate the click-to-dial trigger and centralize the voice calling telephony configuration controls.

---

### Part A — Click-to-Call on Leads Table (`frontend/src/app/leads/page.tsx`)

Inject an instant AI voice calling trigger directly into the action triggers inside the leads database row.

**Implementation Flow:**

> **Current Leads Page Structure**: The existing `/leads/page.tsx` renders leads in a data table. Before implementing, inspect the file to understand:
> - Whether it uses a `<table>` element, a map of `<Card>` components, or a shadcn `DataTable`.
> - Where action buttons are rendered (last column, dropdown menu, or row hover).
> - What lead fields are available (look for `lead.phone`, `lead.contact_phone`, `lead.mobile`, etc. — the field name may vary).
> - The existing import structure so you add voice-api imports in the same pattern.
>
> Read the file FIRST before writing any code.

1. Locate the existing leads table rendering logic (or lead actions column in `/leads/page.tsx`).
2. Add a new action option or direct button styled as a phone icon: `📞 Call Lead` or `📞 Dial`.
3. Action Trigger:
   - On click, normalize the phone number to E.164 format. **Create a small inline helper** at the top of the file (do NOT import from `@/outbound` — that module does not exist):
     ```typescript
     function normalisePhoneE164(raw: string): string {
       const digits = raw.replace(/\D/g, '');
       if (digits.startsWith('91') && digits.length === 12) return `+${digits}`;
       if (digits.length === 10) return `+91${digits}`;
       return raw.startsWith('+') ? raw : `+${digits}`;
     }
     ```
   - Shows a custom "Dialing..." spinner on click, blocking double clicks.
    - Hits `dispatchCall()` with fields mapped from the lead object. **Check the actual field names** in the leads data structure — they might be `lead.name` or `lead.contact_name` or `lead.business_name`. Map to the API shape:
      ```typescript
      dispatchCall({
        phone: normalisePhoneE164(lead.phone ?? lead.contact_phone ?? ''),
        lead_name: lead.name ?? lead.contact_name ?? 'there',
        business_name: lead.business_name ?? 'our company',
        service_type: lead.business_type ?? lead.category ?? 'our service',
      })
      ```
      Use nullish coalescing (`??`) to fall back to backend defaults if fields are missing.
   - On success: fires a radar green check `sonner` toast: "Outbound AI Agent dispatched to [Lead Name] successfully."
   - On error: displays red alert `sonner` toast showing backend error details.

---

### Part B — Voice Telephony Settings Tab (`frontend/src/app/settings/page.tsx`)

Inject a "Voice Configuration" tab inside the existing system Settings layout page.

> **IMPORTANT**: The current `settings/page.tsx` uses `<Tabs>` with these existing tab values: `"variables"` (ENV VARIABLES), `"export"` (EXPORT .ENV), `"help"` (HELP & TIPS). All current tabs manage **frontend** `.env` variables via localStorage. The Voice tab is fundamentally different — it calls `getBackendSettings()` from the **FastAPI backend** (live server-side data, not localStorage).

**Features & Layout:**
1. **Settings Tab Panel**:
   - Add a new `<TabsTrigger value="voice">VOICE TELEPHONY</TabsTrigger>` to the existing `<TabsList>` (after the `"help"` tab).
   - Add a matching `<TabsContent value="voice">` section below the existing tab contents.
2. **Dynamic Configuration Form**:
    - On mount, calls `getBackendSettings()` to retrieve environment properties from the FastAPI process.

      > **API Response Shape** from `GET /voice-api/settings`:
      > The backend returns a dictionary where each key is an env var name and each value is an object:
      > ```json
      > {
      >   "LIVEKIT_URL": { "value": "wss://xxx.livekit.cloud", "configured": true },
      >   "LIVEKIT_API_KEY": { "value": "APIxxxx", "configured": true },
      >   "LIVEKIT_API_SECRET": { "value": "●●●●●●●●", "configured": true },
      >   "GOOGLE_API_KEY": { "value": "", "configured": false }
      > }
      > ```
      > Use the `configured` boolean to determine whether to show the masked indicator or an empty input. Keys where `configured: false` should show empty inputs with placeholder text.

   - Form renders:
     - Sensitive credentials (`LIVEKIT_API_SECRET`, `GOOGLE_API_KEY`, `VOBIZ_PASSWORD`) masked:
       - Displays: `●●●●●●●●●●●● (Configured)`
       - Shows a small `Reconfigure` outline button. Clicking it swaps the masked indicator with an active text input to let developers rewrite/override variables.
     - Non-sensitive variables (`LIVEKIT_URL`, `GEMINI_TTS_VOICE`, `VOBIZ_SIP_DOMAIN`, `VOBIZ_OUTBOUND_NUMBER`, `DEFAULT_TRANSFER_NUMBER`) displayed as standard text inputs showing active values.
   - **Save Config Button**: Updates backend credentials by submitting a mapped object payload to `saveBackendSettings(mappedValues)`. Emits a toast notification and refreshes local states.
3. **"Register SIP Trunk" Control Panel**:
   - Provide a distinct setup card/section in the settings tab.
   - Subtitle: "ONE-TIME SIP TRUNK CREATION FOR TELEPHONY ACCESS"
   - Button: `REGISTER VOBIZ SIP TRUNK`.
    - Action: Triggers `setupTrunk()` with a loading spinner on the button (disable during request). Handle all outcomes:
      - **Success**: Response is `{ status: "created", trunk_id: "ST_xxxxx" }`. Show green toast: "SIP trunk registered: ST_xxxxx". Display the trunk_id in a read-only input below the button.
      - **Error 400**: "Configure LiveKit and Vobiz credentials first." — show amber warning toast prompting the user to fill in credentials above.
      - **Error 500**: "Trunk creation failed: [detail]" — show red error toast with the backend error message.
      - **Already configured**: If a trunk ID is already visible in the settings (check for `OUTBOUND_TRUNK_ID` in the settings response), show it as read-only and change the button text to "TRUNK ALREADY REGISTERED" (disabled).

### Design Aesthetics
- Masked inputs: Clean outline widgets showing `text-muted-foreground/60`.
- Control cards: Sleek borders styled as deep slate `<Card className="bg-card/40 border-border/50 p-6">`.

## Detailed TODO

- [ ] Step 1: Locate and inspect `d:\clienthunter-pro\frontend\src\app\leads/page.tsx` or its child table rows components.
- [ ] Step 2: Implement the Click-to-Call phone buttons in rows actions, connecting to `dispatchCall` with spinner states and Sonner alerts.
- [ ] Step 3: Inspect `d:\clienthunter-pro\frontend\src\app\settings/page.tsx` layout structure.
- [ ] Step 4: Inject the new `Voice Telephony` tabs and render config items.
- [ ] Step 5: Implement credential masking states and toggles.
- [ ] Step 6: Connect one-click `setupTrunk()` button triggers in settings.
- [ ] Step 7: Verify strict typescript compiling inside frontend (`pnpm typecheck`).
- [ ] Step 8: Validate standard code lints (`pnpm lint`).

## Files to Read First

- `d:\clienthunter-pro\frontend\src\lib\voice-api.ts` — API endpoints `dispatchCall`, `getBackendSettings`, `saveBackendSettings`, `setupTrunk`.
- `d:\clienthunter-pro\docs\instructions.md` — Reference integration manual.

## Files to Edit

- `d:\clienthunter-pro\frontend\src\app\leads/page.tsx` — Add click-to-dial column actions.
- `d:\clienthunter-pro\frontend\src\app\settings/page.tsx` — Integrate dynamic Voice credentials and Trunk settings panel.

## Success Criteria

- [ ] Leads rows render working Phone buttons. Clicking dispatches real calls to backend and toasts outcomes.
- [ ] Settings panels correctly show a fully custom `Voice Telephony` tab selector.
- [ ] Credentials load and mask secret keys, providing clear toggles to re-evaluate them.
- [ ] Register SIP Trunk successfully sends initialization flags to `/voice-api/setup/trunk` and updates parameters on callback.
- [ ] Frontend compiles cleanly with zero TypeScript errors or lint blocks.

## Rules

- Reuse standard shadcn buttons and input elements.
- Maintain consistent E.164 normalization checks on dialing dispatches.
- Strict typing checks must compile cleanly.
- Do NOT import from `@/outbound` — use the inline normaliser helper defined above.
````

---

### Part C — Dashboard Voice Stats Cards (`frontend/src/app/page.tsx`)

This sub-task was originally planned as part of TASK-09 but was separated during task renumbering. It adds voice statistics to the **existing home dashboard**.

> Copy-paste the following addendum into the **same conversation** as TASK-10 (after Parts A & B are done).

````
## Addendum: Dashboard Voice Stats Integration

### Your Task

Extend the existing **Dashboard page** (`frontend/src/app/page.tsx`) to include a "VOICE STATS" section that displays live backend metrics.

### Implementation

1. Import `useVoiceStats` from `@/hooks/use-voice-stats` (created in TASK-02).

> **Current Dashboard Structure**: The existing `page.tsx` renders a stats section using `StatsCard` components in a grid. Look for the existing pattern — it likely uses:
> ```tsx
> <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
>   <StatsCard ... />
> </div>
> ```
> Add your voice stats section BELOW the existing grid. Match the same `StatsCard` component if it exists, or create inline stat cards matching the same visual style. Import `useVoiceStats` alongside existing imports.

2. Below the existing stats cards section, add a new section:
   - Heading: `VOICE OPERATIONS` (using Orbitron `font-display`, `tracking-widest`, `text-muted-foreground`)
   - Render 4 stat cards in a responsive grid (`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4`):
     - **Total Calls** — `stats.total_calls` — Phone icon — amber accent
     - **Booked** — `stats.booked` — CalendarCheck icon — green accent
     - **Avg Duration** — `stats.avg_duration_seconds` (format as `Xm Ys`) — Clock icon — slate
     - **Success Rate** — calculated as `stats.total_calls > 0 ? ((stats.booked / stats.total_calls) * 100).toFixed(1) : '0.0'` + `%` suffix — TrendingUp icon — green if > 30%, amber otherwise. Always guard against division by zero.
3. Handle loading state with skeleton cards; handle error state gracefully (hide section or show inline error).
4. If `stats.total_calls === 0`, show a muted banner: "No voice calls recorded yet. Dispatch your first call from the Leads page."

### Files to Edit

- `d:\clienthunter-pro\frontend\src\app\page.tsx` — Add voice stats section below existing cards.

### Success Criteria

- [ ] Dashboard shows voice stats cards when backend is running and has data.
- [ ] Stats gracefully handle zero-state and backend-offline scenarios.
- [ ] `pnpm typecheck` and `pnpm lint` pass.
````

---

### Phase 2 & 3 Complete 🎉

All 10 structured Tasks have been successfully formulated and recorded in details.
- **Part 1 (Tasks 1 to 5)**: [FR_BD_CONNECTION_PROMPT.md](file:///d:/clienthunter-pro/docs/FR_BD_CONNECTION_PROMPT.md)
- **Part 2 (Tasks 6 to 10)**: [FR_BD_CONNECTION_PROMPT_PART2.md](file:///d:/clienthunter-pro/docs/FR_BD_CONNECTION_PROMPT_PART2.md)
