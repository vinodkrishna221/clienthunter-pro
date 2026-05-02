'use client';

import { useState, useEffect } from 'react';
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
} from 'lucide-react';
import { toast } from 'sonner';

export default function SettingsPage() {
  const [variables, setVariables] = useState<EnvVariable[]>([]);
  const [showSensitive, setShowSensitive] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setVariables(loadSettings());
  }, []);

  const handleChange = (key: string, value: string) => {
    setVariables((prev) =>
      prev.map((v) => (v.key === key ? { ...v, value } : v)),
    );
  };

  const handleSave = () => {
    saveSettings(variables);
    toast.success('Settings saved to browser LocalStorage');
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
    setShowSensitive((prev) => ({ ...prev, [key]: !prev[key] }));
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

      <Tabs defaultValue="variables" className="space-y-4">
        <TabsList className="font-display text-xs tracking-wider">
          <TabsTrigger value="variables">ENV VARIABLES</TabsTrigger>
          <TabsTrigger value="export">EXPORT .ENV</TabsTrigger>
          <TabsTrigger value="help">HELP & TIPS</TabsTrigger>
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
                        variable.sensitive && !showSensitive[variable.key]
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
                        {showSensitive[variable.key] ? (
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
      </Tabs>
    </div>
  );
}
