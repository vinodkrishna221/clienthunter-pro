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
    description: 'Used by the Outbound agent to send WhatsApp messages (1k msgs/mo in sandbox)',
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
    description: 'The Phone Number ID from your Meta WhatsApp Business API setup',
    getFrom: 'Meta for Developers → WhatsApp → Getting Started → Phone Number ID (developers.facebook.com)',
    placeholder: '1234567890',
    sensitive: false,
  },
];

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

export function getVariable(key: string): string | undefined {
  const variables = loadSettings();
  return variables.find((v) => v.key === key)?.value || undefined;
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
