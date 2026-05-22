// ── Voice API client ──────────────────────────────────────
// All requests are proxied through Next.js rewrites:
//   /voice-api/* → http://localhost:8000/api/*
// See: next.config.ts
// ─────────────────────────────────────────────────────────

import { buildCredentials } from '@/settings/settings-manager';

const BASE = '/voice-api';

// ── Generic fetch wrapper ─────────────────────────────────

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const credentials = buildCredentials();
  
  // The backend UserCredentials model expects SUPABASE_SERVICE_KEY
  if (credentials['SUPABASE_KEY'] && !credentials['SUPABASE_SERVICE_KEY']) {
    credentials['SUPABASE_SERVICE_KEY'] = credentials['SUPABASE_KEY'];
  }

  // Inject credentials into the body for POST/PUT/PATCH requests
  if (options?.body && typeof options.body === 'string') {
    try {
      const parsedBody = JSON.parse(options.body);
      if (typeof parsedBody === 'object' && parsedBody !== null) {
        parsedBody.credentials = credentials;
        options.body = JSON.stringify(parsedBody);
      }
    } catch (e) {
      // Ignore parse errors
    }
  }

  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Credentials': btoa(JSON.stringify(credentials)),
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Voice API error ${res.status}: ${body}`);
  }

  return res.json() as Promise<T>;
}

// ── TypeScript interfaces ─────────────────────────────────

export interface CallRequest {
  phone: string;
  lead_name?: string;
  business_name?: string;
  service_type?: string;
  system_prompt?: string;
  agent_profile_id?: string;
}

export interface CallLog {
  id: string;
  phone_number: string;
  lead_name: string | null;
  outcome: string | null;
  reason: string | null;
  duration_seconds: number | null;
  recording_url: string | null;
  notes: string | null;
  timestamp: string;
}

export interface VoiceStats {
  total_calls: number;
  booked: number;
  not_interested: number;
  avg_duration_seconds: number;
  booking_rate_percent: number;
  outcomes: Record<string, number>;
  timeline: { date: string; count: number }[];
  duration_by_outcome: Record<string, number>;
}

export interface Appointment {
  id: string;
  name: string;
  phone: string;
  date: string;
  time: string;
  service: string;
  status: string;
  calcom_booking_uid?: string;
  created_at: string;
}

export interface Campaign {
  id: string;
  name: string;
  status: 'active' | 'paused' | 'completed';
  contacts_json: string;
  schedule_type: 'once' | 'daily' | 'weekdays';
  schedule_time: string;
  call_delay_seconds: number;
  system_prompt: string | null;
  agent_profile_id: string | null;
  created_at: string;
  last_run_at: string | null;
  total_dispatched: number;
  total_failed: number;
}

export interface CreateCampaignRequest {
  name: string;
  contacts: {
    phone: string;
    lead_name?: string;
    business_name?: string;
    service_type?: string;
  }[];
  schedule_type?: 'once' | 'daily' | 'weekdays';
  schedule_time?: string;
  call_delay_seconds?: number;
  system_prompt?: string;
  agent_profile_id?: string;
}

export interface AgentProfile {
  id: string;
  name: string;
  voice: string;
  model: string;
  system_prompt: string | null;
  enabled_tools: string;
  is_default: number;
  created_at: string;
}

export interface CrmContact {
  phone_number: string;
  lead_name: string | null;
  total_calls: number;
  booked: number;
  last_call: string;
  last_outcome: string | null;
}

export interface LogEntry {
  id: string;
  source: string;
  level: string;
  message: string;
  detail: string | null;
  timestamp: string;
}

// ── Call dispatch ─────────────────────────────────────────

export async function dispatchCall(
  data: CallRequest,
): Promise<{ status: string; room: string; phone: string }> {
  return api('/call', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ── Calls ─────────────────────────────────────────────────

export async function getCalls(
  page = 1,
  limit = 20,
): Promise<CallLog[]> {
  return api(`/calls?page=${page}&limit=${limit}`);
}

export async function updateCallNotes(
  callId: string,
  notes: string,
): Promise<{ status: string }> {
  return api(`/calls/${callId}/notes`, {
    method: 'PATCH',
    body: JSON.stringify({ notes }),
  });
}

// ── Stats ─────────────────────────────────────────────────

export async function getVoiceStats(): Promise<VoiceStats> {
  return api('/stats');
}

// ── Appointments ──────────────────────────────────────────

export async function getAppointments(date?: string): Promise<Appointment[]> {
  const qs = date ? `?date=${encodeURIComponent(date)}` : '';
  return api(`/appointments${qs}`);
}

export async function cancelAppointment(
  id: string,
): Promise<{ status: string }> {
  return api(`/appointments/${id}`, { method: 'DELETE' });
}

// ── Prompt ────────────────────────────────────────────────

export async function getPrompt(): Promise<{
  prompt: string;
  is_custom: boolean;
}> {
  return api('/prompt');
}

export async function savePrompt(
  prompt: string,
): Promise<{ status: string }> {
  return api('/prompt', {
    method: 'POST',
    body: JSON.stringify({ prompt }),
  });
}

export async function resetPrompt(): Promise<{
  status: string;
  prompt: string;
}> {
  return api('/prompt', { method: 'DELETE' });
}

// ── Settings ──────────────────────────────────────────────

export async function getBackendSettings(): Promise<
  Record<string, { value: string; configured: boolean }>
> {
  return api('/settings');
}

export async function saveBackendSettings(
  settings: Record<string, string>,
): Promise<{ status: string; count: number }> {
  return api('/settings', {
    method: 'POST',
    body: JSON.stringify({ settings }),
  });
}

// ── SIP trunk setup ───────────────────────────────────────

export async function setupTrunk(): Promise<{
  status: string;
  trunk_id: string;
}> {
  return api('/setup/trunk', { method: 'POST' });
}

// ── Logs ──────────────────────────────────────────────────

export async function getLogs(
  limit = 200,
  level?: string,
  source?: string,
): Promise<LogEntry[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (level) params.set('level', level);
  if (source) params.set('source', source);
  return api(`/logs?${params.toString()}`);
}

export async function clearLogs(): Promise<{ status: string }> {
  return api('/logs', { method: 'DELETE' });
}

// ── CRM ───────────────────────────────────────────────────

export async function getCrmContacts(): Promise<{ data: CrmContact[] }> {
  return api('/crm');
}

export async function getCrmCallHistory(
  phone: string,
): Promise<{ data: CallLog[] }> {
  return api(`/crm/calls?phone=${encodeURIComponent(phone)}`);
}

// ── Agent Profiles ────────────────────────────────────────

export async function getAgentProfiles(): Promise<AgentProfile[]> {
  return api('/agent-profiles');
}

export async function getAgentProfile(id: string): Promise<AgentProfile> {
  return api(`/agent-profiles/${id}`);
}

export async function createAgentProfile(data: {
  name: string;
  voice?: string;
  model?: string;
  system_prompt?: string | null;
  enabled_tools?: string;
  is_default?: boolean;
}): Promise<{ status: string; id: string }> {
  return api('/agent-profiles', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateAgentProfile(
  id: string,
  data: {
    name: string;
    voice?: string;
    model?: string;
    system_prompt?: string | null;
    enabled_tools?: string;
    is_default?: boolean;
  },
): Promise<{ status: string }> {
  return api(`/agent-profiles/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteAgentProfile(
  id: string,
): Promise<{ status: string }> {
  return api(`/agent-profiles/${id}`, { method: 'DELETE' });
}

export async function setDefaultProfile(
  id: string,
): Promise<{ status: string }> {
  return api(`/agent-profiles/${id}/set-default`, { method: 'POST' });
}

// ── Campaigns ─────────────────────────────────────────────

export async function getCampaigns(): Promise<Campaign[]> {
  return api('/campaigns');
}

export async function createCampaign(
  data: CreateCampaignRequest,
): Promise<{ status: string; campaign_id: string; campaign: Campaign }> {
  return api('/campaigns', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function deleteCampaign(
  id: string,
): Promise<{ status: string }> {
  return api(`/campaigns/${id}`, { method: 'DELETE' });
}

export async function runCampaignNow(
  id: string,
): Promise<{ status: string; campaign_id: string }> {
  return api(`/campaigns/${id}/run`, { method: 'POST' });
}

export async function updateCampaignStatus(
  id: string,
  status: 'active' | 'paused' | 'completed',
): Promise<{ status: string }> {
  return api(`/campaigns/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}
