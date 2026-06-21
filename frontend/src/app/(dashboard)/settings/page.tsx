'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  loadSettings,
  saveSettings,
  downloadEnvFile,
  exportEnvFile,
  type EnvVariable,
} from '@/settings/settings-manager';
import { CONSOLIDATED_SCHEMA_SQL } from '@/settings/database-schema';
import {
  Settings,
  Key,
  Download,
  Copy,
  Check,
  Info,
  AlertTriangle,
  ExternalLink,
  Eye,
  EyeOff,
  Radio,
  Loader2,
  RefreshCw,
  Database,
  BookOpen,
  ArrowRight,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getBackendSettings,
  saveBackendSettings,
  setupTrunk,
} from '@/lib/voice-api';
import { createAdminBrowserClient } from '@/lib/admin-supabase-browser';

export default function SettingsPage() {
  const router = useRouter();
  const [variables, setVariables] = useState<EnvVariable[]>([]);
  const [showSensitive, setShowSensitive] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [schemaCopied, setSchemaCopied] = useState(false);
  const [mounted, setMounted] = useState(false);

  // ── Voice tab state ──────────────────────────────────
  // Raw backend settings dictionary
  const [backendCfg, setBackendCfg] = useState<Record<string, { value: string; configured: boolean }>>({});
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  // Editable override values (starts empty; filled when user clicks Reconfigure)
  const [voiceEdits, setVoiceEdits] = useState<Record<string, string>>({});
  // Which secret keys are in "reconfigure" (editing) mode
  const [reconfiguring, setReconfiguring] = useState<Set<string>>(new Set());
  // Saving state
  const [savingVoice, setSavingVoice] = useState(false);
  // Trunk state
  const [trunkId, setTrunkId] = useState<string | null>(null);
  const [registeringTrunk, setRegisteringTrunk] = useState(false);

  // ── Voice Variables Metadata ────────────────────────────
  const VOICE_VARIABLES: EnvVariable[] = [
    {
      key: 'LIVEKIT_URL',
      value: '',
      label: 'LiveKit Server URL',
      description: 'The WebSocket URL for your LiveKit project',
      getFrom: 'LiveKit Cloud → Project → Settings → Keys (cloud.livekit.io)',
      placeholder: 'wss://your-project.livekit.cloud',
      sensitive: false,
    },
    {
      key: 'LIVEKIT_API_KEY',
      value: '',
      label: 'LiveKit API Key',
      description: 'API Key for LiveKit authentication',
      getFrom: 'LiveKit Cloud → Project → Settings → Keys',
      placeholder: 'APIxxxxxxxxxxxxxxxxx',
      sensitive: false,
    },
    {
      key: 'LIVEKIT_API_SECRET',
      value: '',
      label: 'LiveKit API Secret',
      description: 'Secret Key for LiveKit authentication',
      getFrom: 'LiveKit Cloud → Project → Settings → Keys',
      placeholder: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
      sensitive: true,
    },
    {
      key: 'GOOGLE_API_KEY',
      value: '',
      label: 'Google Gemini API Key',
      description: 'API key for Gemini Live (requires Multimodal Live API access)',
      getFrom: 'Google AI Studio → Get API Key (aistudio.google.com/app/apikey)',
      placeholder: 'AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
      sensitive: true,
    },
    {
      key: 'GEMINI_MODEL',
      value: '',
      label: 'Gemini Model',
      description: 'The specific Gemini model to use for the voice agent',
      getFrom: 'N/A - Default is gemini-3.1-flash-live-preview',
      placeholder: 'gemini-3.1-flash-live-preview',
      sensitive: false,
    },
    {
      key: 'GEMINI_TTS_VOICE',
      value: '',
      label: 'Gemini TTS Voice',
      description: 'The voice persona to use for the agent',
      getFrom: 'N/A - Examples: Aoede, Puck, Charon, Kore, Fenrir',
      placeholder: 'Aoede',
      sensitive: false,
    },
    {
      key: 'USE_GEMINI_REALTIME',
      value: '',
      label: 'Use Gemini Realtime API',
      description: 'Enable the true realtime multimodal API (true/false)',
      getFrom: 'N/A - Default: true',
      placeholder: 'true',
      sensitive: false,
    },
    {
      key: 'VOBIZ_SIP_DOMAIN',
      value: '',
      label: 'Vobiz SIP Domain',
      description: 'The SIP domain assigned to your Vobiz account',
      getFrom: 'Vobiz Dashboard → SIP Trunks (vobiz.ai)',
      placeholder: 'xxxxxxxx.sip.vobiz.ai',
      sensitive: false,
    },
    {
      key: 'VOBIZ_USERNAME',
      value: '',
      label: 'Vobiz Username',
      description: 'SIP Username for Vobiz authentication',
      getFrom: 'Vobiz Dashboard → SIP Trunks',
      placeholder: 'your_username',
      sensitive: false,
    },
    {
      key: 'VOBIZ_PASSWORD',
      value: '',
      label: 'Vobiz Password',
      description: 'SIP Password for Vobiz authentication',
      getFrom: 'Vobiz Dashboard → SIP Trunks',
      placeholder: 'your_password',
      sensitive: true,
    },
    {
      key: 'VOBIZ_OUTBOUND_NUMBER',
      value: '',
      label: 'Vobiz Outbound Number',
      description: 'The Caller ID number to show on outbound calls (E.164 format)',
      getFrom: 'Vobiz Dashboard → Numbers',
      placeholder: '+919876543210',
      sensitive: false,
    },
    {
      key: 'DEFAULT_TRANSFER_NUMBER',
      value: '',
      label: 'Default Transfer Number',
      description: 'The phone number the agent transfers calls to (human fallback)',
      getFrom: 'N/A - Your personal or team number',
      placeholder: '+919876543210',
      sensitive: false,
    },
    {
      key: 'S3_ENDPOINT_URL',
      value: '',
      label: 'S3 Endpoint URL',
      description: 'URL for Supabase Storage (Call Recordings)',
      getFrom: 'Supabase Dashboard → Project Settings → Storage',
      placeholder: 'https://xxxxxxxxxxxxxxxx.supabase.co/storage/v1/s3',
      sensitive: false,
    },
    {
      key: 'S3_ACCESS_KEY_ID',
      value: '',
      label: 'S3 Access Key ID',
      description: 'Access Key for Supabase Storage',
      getFrom: 'Supabase Dashboard → Project Settings → Storage',
      placeholder: 'your-access-key',
      sensitive: false,
    },
    {
      key: 'S3_SECRET_ACCESS_KEY',
      value: '',
      label: 'S3 Secret Access Key',
      description: 'Secret Key for Supabase Storage',
      getFrom: 'Supabase Dashboard → Project Settings → Storage',
      placeholder: 'your-secret-key',
      sensitive: true,
    },
    {
      key: 'S3_REGION',
      value: '',
      label: 'S3 Region',
      description: 'Region for Supabase Storage',
      getFrom: 'Supabase Dashboard → Project Settings → General',
      placeholder: 'ap-northeast-1',
      sensitive: false,
    },
    {
      key: 'S3_BUCKET',
      value: '',
      label: 'S3 Bucket',
      description: 'The bucket name for call recordings',
      getFrom: 'Supabase Dashboard → Storage → Buckets',
      placeholder: 'call-recordings',
      sensitive: false,
    },
    {
      key: 'CALCOM_API_KEY',
      value: '',
      label: 'Cal.com API Key',
      description: 'API key for calendar bookings',
      getFrom: 'Cal.com Settings → Security → API Keys',
      placeholder: 'cal_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
      sensitive: true,
    },
    {
      key: 'CALCOM_EVENT_TYPE_ID',
      value: '',
      label: 'Cal.com Event Type ID',
      description: 'The ID of the event type to book',
      getFrom: 'Cal.com → Event Types → Edit (ID in URL)',
      placeholder: '123456',
      sensitive: false,
    },
    {
      key: 'CALCOM_TIMEZONE',
      value: '',
      label: 'Cal.com Timezone',
      description: 'Default timezone for bookings',
      getFrom: 'N/A - Example: Asia/Kolkata',
      placeholder: 'Asia/Kolkata',
      sensitive: false,
    },
    {
      key: 'TWILIO_ACCOUNT_SID',
      value: '',
      label: 'Twilio Account SID',
      description: 'Account SID for SMS confirmations',
      getFrom: 'Twilio Console → Account Info',
      placeholder: 'ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
      sensitive: false,
    },
    {
      key: 'TWILIO_AUTH_TOKEN',
      value: '',
      label: 'Twilio Auth Token',
      description: 'Auth Token for SMS confirmations',
      getFrom: 'Twilio Console → Account Info',
      placeholder: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
      sensitive: true,
    },
    {
      key: 'TWILIO_FROM_NUMBER',
      value: '',
      label: 'Twilio From Number',
      description: 'Twilio Phone Number to send SMS from',
      getFrom: 'Twilio Console → Phone Numbers',
      placeholder: '+1234567890',
      sensitive: false,
    },
    {
      key: 'DEEPGRAM_API_KEY',
      value: '',
      label: 'Deepgram API Key',
      description: 'API key for fallback STT',
      getFrom: 'Deepgram Console → API Keys',
      placeholder: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
      sensitive: true,
    },
  ];

  useEffect(() => {
    setMounted(true);
    setVariables(loadSettings());
  }, []);

  // Fetch backend settings when voice tab is first needed
  const fetchBackendSettings = async () => {
    setVoiceLoading(true);
    setVoiceError(null);
    try {
      const data = await getBackendSettings();
      setBackendCfg(data);
      // Pre-populate plain-key edits from current values
      const edits: Record<string, string> = {};
      for (const variable of VOICE_VARIABLES) {
        if (!variable.sensitive) {
          const val = Reflect.get(data, variable.key)?.value ?? '';
          Reflect.set(edits, variable.key, val);
        }
      }
      setVoiceEdits(edits);
      // Check if trunk already registered
      const trunkIdVal = Reflect.get(data, 'OUTBOUND_TRUNK_ID')?.value;
      if (trunkIdVal) {
        setTrunkId(trunkIdVal);
      }
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : 'Failed to load voice config');
    } finally {
      setVoiceLoading(false);
    }
  };

  const handleChange = (key: string, value: string) => {
    setVariables((prev) =>
      prev.map((v) => (v.key === key ? { ...v, value } : v)),
    );
  };

  const handleSave = async () => {
    saveSettings(variables);
    toast.success('Settings saved to browser LocalStorage');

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
  };

  const handleDownloadEnvFile = () => {
    downloadEnvFile();
    toast.success('.env file downloaded');
  };

  const handleCopyEnv = async () => {
    const envContent = exportEnvFile();
    await navigator.clipboard.writeText(envContent);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleSensitive = (key: string) => {
    setShowSensitive((prev) => {
      const next = { ...prev };
      Reflect.set(next, key, !Reflect.get(prev, key));
      return next;
    });
  };

  const configuredCount = variables.filter((v) => v.value).length;
  const totalCount = variables.length;

  if (!mounted) {
    return (
      <div className="flex-1 space-y-6 pb-10">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
              SETTINGS
            </h1>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 pb-10">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
            SETTINGS
          </h1>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
            CONFIGURE ENVIRONMENT VARIABLES
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-xs">
            {configuredCount}/{totalCount} CONFIGURED
          </Badge>
        </div>
      </div>

      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle className="font-display tracking-wide">
          WHERE SETTINGS ARE STORED
        </AlertTitle>
        <AlertDescription className="font-mono text-xs">
          Settings are saved in your browser&apos;s <strong>LocalStorage</strong> under the
          key <code className="rounded bg-muted px-1">clienthunter-settings</code>.
          This means settings are stored locally on this device and browser only. To use
          these variables with the CLI tools (scraper, AI, etc.), download the .env file
          and place it in the project root.
        </AlertDescription>
      </Alert>

      <Tabs 
        defaultValue="variables" 
        className="space-y-4"
        onValueChange={(val) => {
          if (val === 'voice' && Object.keys(backendCfg).length === 0) {
            void fetchBackendSettings();
          }
        }}
      >
        <TabsList className="font-display text-xs tracking-wider">
          <TabsTrigger value="variables">ENV VARIABLES</TabsTrigger>
          <TabsTrigger value="export">EXPORT .ENV</TabsTrigger>
          <TabsTrigger value="database">DATABASE SETUP</TabsTrigger>
          <TabsTrigger value="help">HELP & TIPS</TabsTrigger>
          <TabsTrigger value="voice">VOICE TELEPHONY</TabsTrigger>
          <TabsTrigger value="docs">DOCUMENTATION</TabsTrigger>
        </TabsList>

        <TabsContent value="variables" className="space-y-4">
          <div className="flex gap-2">
            <Button onClick={handleSave} className="font-display text-xs tracking-wider">
              <Settings className="mr-2 h-3.5 w-3.5" />
              SAVE SETTINGS
            </Button>
            <Button
              variant="outline"
              onClick={handleDownloadEnvFile}
              className="font-display text-xs tracking-wider"
            >
              <Download className="mr-2 h-3.5 w-3.5" />
              DOWNLOAD .ENV
            </Button>
          </div>

          <div className="grid gap-4">
            {variables.map((variable) => (
              <Card key={variable.key} className="border-border/50">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="font-display text-sm font-semibold tracking-wide">
                        {variable.label}
                      </CardTitle>
                      <p className="font-mono text-xs text-muted-foreground">
                        {variable.key}
                      </p>
                    </div>
                    {variable.value && (
                      <Badge
                        variant="default"
                        className="bg-accent text-accent-foreground font-mono text-[10px]"
                      >
                        CONFIGURED
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{variable.description}</p>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground/70">
                    <ExternalLink className="h-3 w-3" />
                    <span className="font-mono text-[10px]">Get from: {variable.getFrom}</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <Label htmlFor={variable.key} className="sr-only">
                      {variable.label}
                    </Label>
                    <Input
                      id={variable.key}
                      type={
                        variable.sensitive && !Reflect.get(showSensitive, variable.key)
                          ? 'password'
                          : 'text'
                      }
                      value={variable.value}
                      onChange={(e) => handleChange(variable.key, e.target.value)}
                      placeholder={variable.placeholder}
                      className="font-mono text-xs"
                    />
                    {variable.sensitive && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => toggleSensitive(variable.key)}
                      >
                        {Reflect.get(showSensitive, variable.key) ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="export" className="space-y-4">
          <Alert>
            <Download className="h-4 w-4" />
            <AlertTitle className="font-display tracking-wide">
              EXPORT FOR CLI USAGE
            </AlertTitle>
            <AlertDescription className="font-mono text-xs">
              The CLI tools (scraper, AI processor, outbound messaging) read from a{' '}
              <code className="rounded bg-muted px-1">.env</code> file in the project root.
              Download the file below and place it in{' '}
              <code className="rounded bg-muted px-1">D:\clienthunter-pro\.env</code>
            </AlertDescription>
          </Alert>

          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="font-display text-sm font-semibold tracking-wide flex items-center gap-2">
                <Key className="h-4 w-4" />
                GENERATED .ENV FILE
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <pre className="overflow-x-auto rounded-lg bg-muted p-4 font-mono text-xs">
                {exportEnvFile() || '# No variables configured yet'}
              </pre>
              <div className="flex gap-2">
                <Button
                  onClick={handleDownloadEnvFile}
                  className="font-display text-xs tracking-wider"
                >
                  <Download className="mr-2 h-3.5 w-3.5" />
                  DOWNLOAD .ENV
                </Button>
                <Button
                  variant="outline"
                  onClick={handleCopyEnv}
                  className="font-display text-xs tracking-wider"
                >
                  {copied ? (
                    <>
                      <Check className="mr-2 h-3.5 w-3.5" />
                      COPIED!
                    </>
                  ) : (
                    <>
                      <Copy className="mr-2 h-3.5 w-3.5" />
                      COPY TO CLIPBOARD
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="database" className="space-y-4">
          <Alert>
            <Database className="h-4 w-4" />
            <AlertTitle className="font-display tracking-wide">
              INITIALIZE YOUR DATABASE SCHEMA
            </AlertTitle>
            <AlertDescription className="font-mono text-xs mt-2 space-y-2">
              <p>Since this application runs entirely on your own Supabase instance, you need to create the required tables before using the AI agents.</p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>Copy the SQL code below.</li>
                <li>Open your <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer" className="underline hover:text-foreground">Supabase Dashboard</a> and go to the <strong>SQL Editor</strong>.</li>
                <li>Paste the code and click <strong>Run</strong>.</li>
              </ol>
            </AlertDescription>
          </Alert>

          <Card className="border-border/50">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="font-display text-sm font-semibold tracking-wide flex items-center gap-2">
                <Database className="h-4 w-4" />
                SQL SCHEMA SCRIPT
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(CONSOLIDATED_SCHEMA_SQL);
                  setSchemaCopied(true);
                  toast.success('Schema copied to clipboard');
                  setTimeout(() => setSchemaCopied(false), 2000);
                }}
                className="font-display text-xs tracking-wider"
              >
                {schemaCopied ? (
                  <>
                    <Check className="mr-2 h-3.5 w-3.5" />
                    COPIED!
                  </>
                ) : (
                  <>
                    <Copy className="mr-2 h-3.5 w-3.5" />
                    COPY SQL SCRIPT
                  </>
                )}
              </Button>
            </CardHeader>
            <CardContent>
              <pre className="max-h-[400px] overflow-y-auto rounded-lg bg-muted p-4 font-mono text-xs border border-border/50 whitespace-pre-wrap">
                {CONSOLIDATED_SCHEMA_SQL}
              </pre>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="help" className="space-y-4">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle className="font-display tracking-wide">
              IMPORTANT REMINDERS
            </AlertTitle>
            <AlertDescription className="font-mono text-xs space-y-2 mt-2">
              <p>Here are some things you might have forgotten:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>
                  <strong>Vercel/Netlify Token:</strong> For the Preview agent to deploy HTML
                  templates, you&apos;ll need a deployment token. Add VERCEL_TOKEN or
                  NETLIFY_TOKEN to the .env file manually.
                </li>
                <li>
                  <strong>Sandbox Limitations:</strong> Mailgun and WhatsApp start in sandbox
                  mode. You need to authorize recipient emails/numbers before sending.
                </li>
                <li>
                  <strong>Supabase RLS:</strong> Row Level Security is disabled for MVP. If
                  you plan to deploy publicly, re-enable RLS and configure policies.
                </li>
                <li>
                  <strong>Rate Limits:</strong> Add 30-60 second delays between outbound
                  messages to avoid bans. This is already configured in the Outbound agent.
                </li>
                <li>
                  <strong>OpenRouter Free Tier:</strong> Only 50 requests per day. Consider
                  upgrading if you have many leads to process.
                </li>
                <li>
                  <strong>Webhooks:</strong> To receive delivery status updates (sent, opened,
                  bounced), configure webhooks in Mailgun/Meta and add the endpoints to your
                  API routes.
                </li>
                <li>
                  <strong>.gitignore:</strong> Make sure your .env file is in .gitignore so
                  you don&apos;t accidentally commit API keys to version control.
                </li>
              </ul>
            </AlertDescription>
          </Alert>

          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="font-display text-sm font-semibold tracking-wide">
                ADDITIONAL VARIABLES YOU MIGHT NEED
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 font-mono text-xs">
                <div className="flex items-start justify-between border-b border-border/30 pb-2">
                  <div>
                    <p className="font-semibold">VERCEL_TOKEN</p>
                    <p className="text-muted-foreground">
                      For Preview agent Vercel deployments
                    </p>
                    <p className="text-muted-foreground/70">
                      Get from: Vercel Dashboard → Settings → Tokens
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    OPTIONAL
                  </Badge>
                </div>
                <div className="flex items-start justify-between border-b border-border/30 pb-2">
                  <div>
                    <p className="font-semibold">NETLIFY_TOKEN</p>
                    <p className="text-muted-foreground">
                      For Preview agent Netlify deployments (alternative to Vercel)
                    </p>
                    <p className="text-muted-foreground/70">
                      Get from: Netlify Dashboard → User Settings → Applications → Personal
                      access tokens
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    OPTIONAL
                  </Badge>
                </div>
                <div className="flex items-start justify-between border-b border-border/30 pb-2">
                  <div>
                    <p className="font-semibold">MAILGUN_FROM_EMAIL</p>
                    <p className="text-muted-foreground">
                      Verified sender email address for Mailgun
                    </p>
                    <p className="text-muted-foreground/70">
                      Get from: Mailgun Dashboard → Sending → Domain Settings → SMTP Credentials
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    OPTIONAL
                  </Badge>
                </div>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold">WHATSAPP_WEBHOOK_VERIFY_TOKEN</p>
                    <p className="text-muted-foreground">
                      Token for verifying WhatsApp webhook endpoints
                    </p>
                    <p className="text-muted-foreground/70">
                      Create your own random string (e.g., &quot;my_verify_token_123&quot;)
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    OPTIONAL
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── VOICE TELEPHONY TAB ────────────────────────────── */}
        <TabsContent value="voice" className="space-y-6">

          {/* Loading */}
          {voiceLoading && (
            <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading voice configuration…
            </div>
          )}

          {/* Error */}
          {!voiceLoading && voiceError && (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
              <p className="font-mono text-sm text-destructive">Error: {voiceError}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void fetchBackendSettings()}
                className="mt-2 font-display text-xs tracking-wider"
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                RETRY
              </Button>
            </div>
          )}

          {/* ── Credential Configuration List ──────────────── */}
          {!voiceLoading && !voiceError && (
            <>
              <div className="space-y-4">
              <div className="flex gap-2">
                <Button
                  disabled={savingVoice}
                  onClick={async () => {
                    setSavingVoice(true);
                    try {
                      const payload: Record<string, string> = {};
                      for (const [k, v] of Object.entries(voiceEdits)) {
                        if (v.trim()) Reflect.set(payload, k, v.trim());
                      }
                      await saveBackendSettings(payload);
                      toast.success('Voice configuration saved to backend.');
                      void fetchBackendSettings();
                      setReconfiguring(new Set());
                    } catch (err) {
                      const msg = err instanceof Error ? err.message : 'Save failed';
                      toast.error(`Save failed: ${msg}`);
                    } finally {
                      setSavingVoice(false);
                    }
                  }}
                  className="font-display text-xs tracking-wider"
                >
                  {savingVoice ? (
                    <><Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />SAVING…</>
                  ) : (
                    <><Settings className="mr-2 h-3.5 w-3.5" />SAVE VOICE CONFIG</>
                  )}
                </Button>
              </div>

              <div className="grid gap-4">
                {VOICE_VARIABLES.map((variable) => {
                  const isConfigured = Reflect.get(backendCfg, variable.key)?.configured ?? false;
                  const isEditing = reconfiguring.has(variable.key);
                  const isMasked = variable.sensitive && isConfigured && !isEditing;

                  return (
                    <Card key={variable.key} className="border-border/50">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <CardTitle className="font-display text-sm font-semibold tracking-wide">
                              {variable.label}
                            </CardTitle>
                            <p className="font-mono text-xs text-muted-foreground">
                              {variable.key}
                            </p>
                          </div>
                          {isConfigured && (
                            <Badge
                              variant="default"
                              className="bg-accent text-accent-foreground font-mono text-[10px]"
                            >
                              CONFIGURED
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">{variable.description}</p>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground/70">
                          <ExternalLink className="h-3 w-3" />
                          <span className="font-mono text-[10px]">Get from: {variable.getFrom}</span>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center gap-2">
                          <Label htmlFor={`voice-${variable.key}`} className="sr-only">
                            {variable.label}
                          </Label>
                          {isMasked ? (
                            <div className="flex h-9 w-full items-center gap-2 rounded-md border border-input bg-muted/30 px-3 py-1 shadow-sm">
                              <span className="font-mono text-sm tracking-widest text-muted-foreground/60">
                                ●●●●●●●●●●●●
                              </span>
                            </div>
                          ) : (
                            <Input
                              id={`voice-${variable.key}`}
                              type={variable.sensitive && !Reflect.get(showSensitive, variable.key) ? 'password' : 'text'}
                              placeholder={variable.placeholder}
                              value={Reflect.get(voiceEdits, variable.key) ?? ''}
                              onChange={(e) =>
                                setVoiceEdits((prev) => {
                                  const next = { ...prev };
                                  Reflect.set(next, variable.key, e.target.value);
                                  return next;
                                })
                              }
                              className="font-mono text-xs"
                            />
                          )}

                          {variable.sensitive && !isMasked && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-9 w-9 shrink-0"
                              onClick={() => toggleSensitive(variable.key)}
                            >
                              {Reflect.get(showSensitive, variable.key) ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                              <span className="sr-only">Toggle visibility</span>
                            </Button>
                          )}

                          {isMasked && (
                            <Button
                              variant="outline"
                              className="font-display text-[10px] tracking-wider shrink-0"
                              onClick={() =>
                                setReconfiguring((prev) => new Set(prev).add(variable.key))
                              }
                            >
                              RECONFIGURE
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* ── SIP Trunk Registration Panel ────────────── */}
            <Card className="bg-card/40 border-border/50 mt-6">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 font-display text-sm font-semibold tracking-widest">
                    <Radio className="h-4 w-4 text-primary" />
                    SIP TRUNK REGISTRATION
                  </CardTitle>
                  <p className="font-mono text-xs text-muted-foreground">
                    ONE-TIME SIP TRUNK CREATION FOR TELEPHONY ACCESS
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  {trunkId ? (
                    <>
                      <Alert className="border-accent/30 bg-accent/10">
                        <Check className="h-4 w-4 text-accent" />
                        <AlertTitle className="font-display text-xs tracking-widest text-accent">
                          TRUNK REGISTERED
                        </AlertTitle>
                        <AlertDescription className="font-mono text-xs">
                          Your SIP trunk is active and ready for outbound calls.
                        </AlertDescription>
                      </Alert>
                      <div className="space-y-1">
                        <Label className="font-display text-[11px] tracking-widest text-muted-foreground">
                          TRUNK ID
                        </Label>
                        <Input
                          readOnly
                          value={trunkId}
                          className="font-mono text-xs text-accent cursor-default"
                        />
                      </div>
                      <Button
                        variant="outline"
                        disabled
                        className="font-display text-xs tracking-wider opacity-60"
                      >
                        TRUNK ALREADY REGISTERED
                      </Button>
                    </>
                  ) : (
                    <>
                      <p className="font-mono text-xs text-muted-foreground">
                        Registers a LiveKit SIP inbound/outbound trunk using your Vobiz credentials.
                        Run this once after configuring credentials above.
                      </p>
                      <Button
                        disabled={registeringTrunk}
                        onClick={async () => {
                          setRegisteringTrunk(true);
                          try {
                            const res = await setupTrunk();
                            setTrunkId(res.trunk_id);
                            toast.success(`SIP trunk registered: ${res.trunk_id}`);
                          } catch (err) {
                            const msg = err instanceof Error ? err.message : '';
                            if (msg.includes('400') || msg.toLowerCase().includes('credentials')) {
                              toast.warning(
                                'Configure LiveKit and Vobiz credentials first.',
                                { duration: 6000 },
                              );
                            } else {
                              toast.error(`Trunk creation failed: ${msg}`);
                            }
                          } finally {
                            setRegisteringTrunk(false);
                          }
                        }}
                        className="font-display text-xs tracking-wider"
                      >
                        {registeringTrunk ? (
                          <><Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />REGISTERING…</>
                        ) : (
                          <><Radio className="mr-2 h-3.5 w-3.5" />REGISTER VOBIZ SIP TRUNK</>
                        )}
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="docs" className="space-y-4">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle className="font-display text-sm font-semibold tracking-wide flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                USER HELP &amp; PORTAL DOCS
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 font-sans text-sm text-zinc-400">
              <p>
                We have compiled a comprehensive, step-by-step user onboarding and configuration guide to help you link your databases, configure scrapers, set up email and WhatsApp channels, and run your AI voice campaigns.
              </p>
              <div className="p-4 rounded border border-primary/20 bg-primary/5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1">
                  <strong className="text-white uppercase tracking-wider block text-xs">Access Full Documentation Portal</strong>
                  <span className="text-xs text-zinc-400 font-sans">Read setup walkthroughs for Supabase, OpenRouter, Apify, Meta APIs, LiveKit, and Vobiz.</span>
                </div>
                <Button onClick={() => router.push('/docs')} size="sm" className="font-display text-xs tracking-wider shrink-0">
                  OPEN PORTAL DOCS
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
