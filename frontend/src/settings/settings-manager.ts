interface EnvVariable {
  key: string;
  value: string;
  label: string;
  description: string;
  getFrom: string;
  placeholder: string;
  sensitive: boolean;
}

interface Settings {
  variables: EnvVariable[];
}

const STORAGE_KEY = 'clienthunter-settings';
const STORAGE_DISPLAY_NAME = 'Browser LocalStorage (clienthunter-settings)';

const DEFAULT_VARIABLES: EnvVariable[] = [
  {
    key: 'APIFY_API_TOKEN',
    value: '',
    label: 'Apify API Token',
    description: 'Used by the Scraper agent to pull business listings from Google Maps',
    getFrom: 'Apify Console → Settings → Integrations → API tokens (apify.com)',
    placeholder: 'apify_api_...',
    sensitive: true,
  },
  {
    key: 'SUPABASE_URL',
    value: '',
    label: 'Supabase Project URL',
    description: 'Your Supabase project URL for database access',
    getFrom: 'Supabase Dashboard → Project Settings → API → Project URL (supabase.com)',
    placeholder: 'https://xxxxx.supabase.co',
    sensitive: false,
  },
  {
    key: 'SUPABASE_KEY',
    value: '',
    label: 'Supabase Anon Key',
    description: 'Your Supabase anonymous/public key for database access',
    getFrom: 'Supabase Dashboard → Project Settings → API → anon/public key (supabase.com)',
    placeholder: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    sensitive: true,
  },
  {
    key: 'SCRAPER_BATCH_SIZE',
    value: '100',
    label: 'Scraper Batch Size',
    description: 'Number of leads to upsert to Supabase in each batch',
    getFrom: 'N/A - This is a configuration value (default: 100)',
    placeholder: '100',
    sensitive: false,
  },
  {
    key: 'OPENROUTER_API_KEY',
    value: '',
    label: 'OpenRouter API Key',
    description: 'Used by the AI agent to score leads and generate messages (50 free daily requests)',
    getFrom: 'OpenRouter Dashboard → Account → Keys (openrouter.ai)',
    placeholder: 'sk-or-v1-...',
    sensitive: true,
  },
  {
    key: 'MAILGUN_API_KEY',
    value: '',
    label: 'Mailgun API Key',
    description: 'Used by the Outbound agent to send emails (5k emails/mo in sandbox)',
    getFrom: 'Mailgun Dashboard → Settings → API Keys (mailgun.com)',
    placeholder: 'your-mailgun-api-key',
    sensitive: true,
  },
  {
    key: 'WHATSAPP_TOKEN',
    value: '',
    label: 'WhatsApp Cloud API Token',
    description: 'Optional — only needed if WHATSAPP_MODE is set to "api". Used by the Outbound agent to send WhatsApp messages via Meta API.',
    getFrom: 'Meta for Developers → WhatsApp Business API → API Setup (developers.facebook.com)',
    placeholder: 'EAA...',
    sensitive: true,
  },
  {
    key: 'MAILGUN_DOMAIN',
    value: '',
    label: 'Mailgun Domain',
    description: 'Your Mailgun sending domain (e.g., sandbox-xxx.mailgun.org)',
    getFrom: 'Mailgun Dashboard → Domains (mailgun.com)',
    placeholder: 'sandbox-xxx.mailgun.org',
    sensitive: false,
  },
  {
    key: 'WHATSAPP_PHONE_ID',
    value: '',
    label: 'WhatsApp Phone Number ID',
    description: 'Optional — only needed if WHATSAPP_MODE is set to "api". The Phone Number ID from your Meta WhatsApp Business API setup.',
    getFrom: 'Meta for Developers → WhatsApp → Getting Started → Phone Number ID (developers.facebook.com)',
    placeholder: '1234567890',
    sensitive: false,
  },
  {
    key: 'WHATSAPP_MODE',
    value: 'click_to_chat',
    label: 'WhatsApp Mode',
    description: 'Set to "click_to_chat" (default, free) to use manual wa.me links from the dashboard, or "api" to use the official Meta WhatsApp Cloud API.',
    getFrom: 'N/A — Options: click_to_chat (default) or api',
    placeholder: 'click_to_chat',
    sensitive: false,
  },
  {
    key: 'OPENROUTER_MODEL',
    value: 'google/learnlm-2.0-flash-experimental',
    label: 'OpenRouter Model',
    description: 'The AI model to use for lead scoring and message generation',
    getFrom: 'N/A - Choose from available models at openrouter.ai/models',
    placeholder: 'google/learnlm-2.0-flash-experimental',
    sensitive: false,
  },
  {
    key: 'VERCEL_TOKEN',
    value: '',
    label: 'Vercel Access Token',
    description: 'Used by the Preview agent to deploy HTML preview pages to Vercel',
    getFrom: 'Vercel Dashboard → Settings → Tokens (vercel.com/account/tokens)',
    placeholder: 'your-vercel-access-token',
    sensitive: true,
  },
  {
    key: 'VERCEL_PROJECT_ID',
    value: '',
    label: 'Vercel Project ID',
    description: 'The Vercel project ID for preview deployments',
    getFrom: 'Vercel Dashboard → Project → Settings → General → Project ID (vercel.com)',
    placeholder: 'prj_...',
    sensitive: false,
  },
  {
    key: 'VERCEL_TEAM_ID',
    value: '',
    label: 'Vercel Team ID',
    description: 'Optional: Only needed if using Vercel Teams',
    getFrom: 'Vercel Dashboard → Team Settings → General → Team ID (vercel.com)',
    placeholder: 'team_...',
    sensitive: false,
  },
  {
    key: 'OUTBOUND_DELAY_MS',
    value: '30000',
    label: 'Outbound Delay (ms)',
    description: 'Delay between outbound sends in milliseconds to avoid rate-limiting/bans',
    getFrom: 'N/A - Configuration value (default: 30000 = 30 seconds)',
    placeholder: '30000',
    sensitive: false,
  },
  {
    key: 'PREVIEW_SCORE_THRESHOLD',
    value: '60',
    label: 'Preview Score Threshold',
    description: 'Minimum AI score (0-100) a lead must reach before a preview page is generated. Leads scored below this are skipped by the Preview agent.',
    getFrom: 'N/A - Configuration value (default: 60). Lower to 50 to cast a wider net.',
    placeholder: '60',
    sensitive: false,
  },
];

export interface Credentials {
  [key: string]: string;
}

export function buildCredentials(): Credentials {
  const variables = loadSettings();
  const creds: Credentials = {};
  for (const v of variables) {
    if (v.value) creds[v.key] = v.value;
  }
  return creds;
}

export function loadSettings(): EnvVariable[] {
  if (typeof window === 'undefined') return DEFAULT_VARIABLES;

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return DEFAULT_VARIABLES;

    const parsed: Settings = JSON.parse(stored);
    return parsed.variables || DEFAULT_VARIABLES;
  } catch {
    return DEFAULT_VARIABLES;
  }
}

export function saveSettings(variables: EnvVariable[]): void {
  if (typeof window === 'undefined') return;

  const settings: Settings = { variables };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function getVariable(key: string, credentials?: Credentials): string | undefined {
  // If credentials are explicitly provided, use them (server-side SaaS path)
  if (credentials) {
    return credentials[key] || undefined;
  }

  // On the client (browser), read from localStorage
  if (typeof window !== 'undefined') {
    const variables = loadSettings();
    return variables.find((v) => v.key === key)?.value || undefined;
  }

  // NO MORE process.env fallback — this was the multi-tenant bug
  return undefined;
}

export function exportEnvFile(): string {
  const variables = loadSettings();
  const lines = variables
    .filter((v) => v.value)
    .map((v) => `${v.key}=${v.value}`);
  return lines.join('\n');
}

export function downloadEnvFile(): void {
  const content = exportEnvFile();
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = '.env';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export { DEFAULT_VARIABLES, STORAGE_KEY, STORAGE_DISPLAY_NAME };
export type { EnvVariable };
