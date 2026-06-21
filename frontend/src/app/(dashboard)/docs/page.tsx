'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  Database,
  Cpu,
  Sparkles,
  Mail,
  Phone,
  ChevronRight,
  Shield,
  AlertTriangle,
  Play
} from 'lucide-react';

// ── Custom Styled Components ─────────────────────────────────



interface InfoBoxProps {
  children: React.ReactNode;
  type?: 'info' | 'warning' | 'security';
  title?: string;
}

const InfoBox = ({ children, type = 'info', title }: InfoBoxProps) => {
  const borderClass =
    type === 'warning'
      ? 'border-amber-500 bg-amber-950/5'
      : type === 'security'
        ? 'border-red-500 bg-red-950/5'
        : 'border-primary/40 bg-primary/5';

  const prefixColor =
    type === 'warning' ? 'text-amber-500' : type === 'security' ? 'text-red-500' : 'text-primary';

  const tag = type === 'warning' ? 'GUIDE_TIP' : type === 'security' ? 'SECURITY_ALERT' : 'USER_NOTE';

  return (
    <div className={`p-4 border-l-4 rounded-r border-y border-r border-zinc-900/40 relative overflow-hidden mb-6 ${borderClass}`}>
      <div className="flex items-center gap-2 mb-2 select-none relative z-10">
        {type === 'security' ? (
          <Shield className="w-4 h-4 text-red-500" />
        ) : type === 'warning' ? (
          <AlertTriangle className="w-4 h-4 text-amber-500" />
        ) : (
          <Sparkles className="w-4 h-4 text-primary" />
        )}
        <span className={`text-[10px] font-mono font-bold tracking-widest ${prefixColor}`}>
          [{tag}]
        </span>
        {title && (
          <span className="text-xs uppercase font-bold tracking-wider text-zinc-200 font-sans">
            {title}
          </span>
        )}
      </div>
      <div className="text-xs md:text-sm text-zinc-400 leading-relaxed font-sans relative z-10">
        {children}
      </div>
    </div>
  );
};

// ── Sidebar Categories & Items ────────────────────────────────

interface SidebarItem {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface SidebarCategory {
  title: string;
  items: SidebarItem[];
}

const NAVIGATION: SidebarCategory[] = [
  {
    title: 'Getting Started',
    items: [
      { id: 'intro', title: 'Onboarding Overview', icon: BookOpen },
      { id: 'byok-setup', title: '1. Supabase DB Setup', icon: Database },
    ],
  },
  {
    title: 'Configuration Guides',
    items: [
      { id: 'scraping-ai', title: '2. Scraper & AI Setup', icon: Cpu },
      { id: 'outbound-channels', title: '3. Cold outreach Setup', icon: Mail },
      { id: 'voice-telephony', title: '4. Voice & Telephony', icon: Phone },
    ],
  },
  {
    title: 'Operational Workflows',
    items: [
      { id: 'operation-workflows', title: 'Step-by-Step Guide', icon: Play },
    ],
  },
];

// ── Page Main Component ───────────────────────────────────────

export default function DocsPage() {
  const [activeSection, setActiveSection] = useState('intro');

  useEffect(() => {
    const flatItems = NAVIGATION.flatMap(cat => cat.items);
    const matched = flatItems.find(i => i.id === activeSection);
    if (matched) {
      document.title = `${matched.title} | ClientHunter Pro Help`;
    }
  }, [activeSection]);

  const handleSectionChange = (id: string) => {
    setActiveSection(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── Render Content Sections ─────────────────────────────────

  const renderContent = () => {
    switch (activeSection) {
      case 'intro':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-primary/10 border border-primary/30 text-[10px] text-primary font-mono select-none uppercase tracking-widest">
                Introduction
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight leading-none uppercase font-display">
                ClientHunter Pro Onboarding
              </h1>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans max-w-3xl">
                Welcome to ClientHunter Pro! This documentation guides you through setting up your private credentials and running automated outbound pipelines. Follow these steps to configure your account and launch campaigns.
              </p>
            </div>

            <hr className="border-border/40 my-6" />

            <div className="space-y-6">
              <h3 id="how-it-works" className="text-base md:text-lg font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-primary">{"//"}</span> Core Outreach Strategy
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                ClientHunter Pro bypasses cold outreach noise by programmatically building and delivering personalized website preview links to business owners. Rather than sending generic sales copy, the system scrapes businesses, qualifications, deploys a custom-designed mockup page on Vercel, and triggers cold outreach drafts. This is followed by an outbound voice call placed by your customized real-time AI Voice Agent.
              </p>

              <InfoBox type="info" title="The Bring Your Own Keys (BYOK) Model">
                To guarantee absolute data compliance and security, ClientHunter Pro runs on a <strong>Bring Your Own Keys</strong> architecture. Your scraped prospects, HTML templates, outreach templates, calling campaigns, and API credentials are kept inside your private, isolated Supabase database project. The portal coordinates these statelessly during execution, ensuring the platform administration never holds your keys or leads.
              </InfoBox>

              <h3 id="setup-steps-list" className="text-base md:text-lg font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-primary">{"//"}</span> Onboarding Checklist
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                To configure the portal successfully, you will proceed through four setup stages:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-sans text-xs md:text-sm text-zinc-400">
                <div className="p-4 border border-border/50 bg-zinc-950/40 rounded flex items-start gap-3">
                  <span className="w-6 h-6 rounded bg-primary/10 border border-primary/30 flex items-center justify-center font-mono text-primary font-bold shrink-0">1</span>
                  <div>
                    <strong className="text-zinc-200 block uppercase tracking-wider mb-1">Supabase DB Setup</strong>
                    Create a free Supabase instance and run the schema script to host your local data.
                  </div>
                </div>
                <div className="p-4 border border-border/50 bg-zinc-950/40 rounded flex items-start gap-3">
                  <span className="w-6 h-6 rounded bg-primary/10 border border-primary/30 flex items-center justify-center font-mono text-primary font-bold shrink-0">2</span>
                  <div>
                    <strong className="text-zinc-200 block uppercase tracking-wider mb-1">Scraper &amp; AI Setup</strong>
                    Link Apify (for Google Maps crawling) and OpenRouter (for AI copywriting).
                  </div>
                </div>
                <div className="p-4 border border-border/50 bg-zinc-950/40 rounded flex items-start gap-3">
                  <span className="w-6 h-6 rounded bg-primary/10 border border-primary/30 flex items-center justify-center font-mono text-primary font-bold shrink-0">3</span>
                  <div>
                    <strong className="text-zinc-200 block uppercase tracking-wider mb-1">Outreach Setup</strong>
                    Link Mailgun (for cold emails) and Meta Developer Portal (for automated WhatsApp).
                  </div>
                </div>
                <div className="p-4 border border-border/50 bg-zinc-950/40 rounded flex items-start gap-3">
                  <span className="w-6 h-6 rounded bg-primary/10 border border-primary/30 flex items-center justify-center font-mono text-primary font-bold shrink-0">4</span>
                  <div>
                    <strong className="text-zinc-200 block uppercase tracking-wider mb-1">Voice &amp; Telephony</strong>
                    Bind LiveKit Cloud WebRTC and Vobiz SIP credentials to launch your voice caller.
                  </div>
                </div>
              </div>
            </div>
          </>
        );

      case 'byok-setup':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-primary/10 border border-primary/30 text-[10px] text-primary font-mono select-none uppercase tracking-widest">
                Database Config
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight leading-none uppercase font-display">
                1. Supabase Database Setup
              </h1>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans max-w-3xl">
                Set up a private, free Supabase database to host your prospects, call logs, settings, and outreach templates.
              </p>
            </div>

            <hr className="border-border/40 my-6" />

            <div className="space-y-6 font-sans">
              <h3 id="create-supabase" className="text-base md:text-lg font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-primary">{"//"}</span> Step A: Start a Supabase Project
              </h3>
              <ol className="list-decimal pl-5 space-y-2 text-zinc-400 text-sm">
                <li>Navigate to <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-primary hover:underline flex-inline items-center gap-1">supabase.com</a> and sign up for a free tier account.</li>
                <li>Click <strong className="text-zinc-200">New Project</strong> in your organization workspace.</li>
                <li>Enter a project name (e.g., &quot;ClientHunter BYOK&quot;), assign a secure database password, and select a regional host closest to your operation. Wait a few minutes for the instance to provision.</li>
              </ol>

              <h3 id="run-schema-sql" className="text-base md:text-lg font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-primary">{"//"}</span> Step B: Run the SQL Tables Schema
              </h3>
              <p className="text-zinc-400 text-sm">
                To build the required database structure (tables for leads, campaigns, templates, call logs, settings), you must run the project schema:
              </p>
              <ol className="list-decimal pl-5 space-y-2 text-zinc-400 text-sm">
                <li>Go to the <strong className="text-zinc-200">Settings</strong> page inside the ClientHunter Pro dashboard.</li>
                <li>Navigate to the <strong className="text-zinc-200">DATABASE SETUP</strong> tab.</li>
                <li>Click <strong className="text-primary">COPY SQL SCRIPT</strong> to load the full PostgreSQL database schema into your clipboard.</li>
                <li>Open your Supabase Project Dashboard, select the <strong className="text-zinc-200">SQL Editor</strong> in the left sidebar, click <strong className="text-zinc-200">New Query</strong>, paste the copied script, and click <strong className="text-primary">Run</strong>.</li>
              </ol>

              <InfoBox type="warning" title="Required Table Schemas Created">
                Running the SQL schema creates critical operational tables including `leads`, `pipeline_runs`, `templates`, `call_logs`, `appointments`, `campaigns`, `settings`, `contact_memory`, and `agent_profiles`.
              </InfoBox>

              <h3 id="input-keys" className="text-base md:text-lg font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-primary">{"//"}</span> Step C: Link Database Credentials
              </h3>
              <ol className="list-decimal pl-5 space-y-2 text-zinc-400 text-sm">
                <li>Inside your Supabase project dashboard, navigate to <strong className="text-zinc-200">Project Settings (Gear icon) → API</strong>.</li>
                <li>Locate the <strong className="text-zinc-200">Project URL</strong> and copy the address. Open ClientHunter Pro <strong className="text-zinc-200">Settings</strong>, scroll down to the `SUPABASE_URL` input card, and paste the URL.</li>
                <li>Return to Supabase API settings, copy the public <strong className="text-zinc-200">anon / public key</strong> (JWT token), return to the portal, and paste it into the `SUPABASE_KEY` settings field.</li>
                <li>Click <strong className="text-primary">SAVE SETTINGS</strong>. Your dashboard will now read and write directly to your database.</li>
              </ol>
            </div>
          </>
        );

      case 'scraping-ai':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-primary/10 border border-primary/30 text-[10px] text-primary font-mono select-none uppercase tracking-widest">
                Data &amp; Intelligence
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight leading-none uppercase font-display">
                2. Lead Scraping &amp; AI Config
              </h1>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans max-w-3xl">
                Configure your search crawling parameters and OpenRouter API tokens to find and qualify high-relevance leads.
              </p>
            </div>

            <hr className="border-border/40 my-6" />

            <div className="space-y-6 font-sans">
              <h3 id="apify-setup" className="text-base md:text-lg font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-primary">{"//"}</span> Apify Google Maps Scraper Setup
              </h3>
              <p className="text-zinc-400 text-sm">
                ClientHunter Pro crawls local business registries via the Apify Google Maps actor. To link it:
              </p>
              <ol className="list-decimal pl-5 space-y-2 text-zinc-400 text-sm">
                <li>Create an account at <a href="https://apify.com" target="_blank" rel="noreferrer" className="text-primary hover:underline">apify.com</a>. Free accounts receive $5 in monthly credits, sufficient for hundreds of scrapes.</li>
                <li>Go to <strong className="text-zinc-200">Settings → Integrations → API Tokens</strong> and copy your personal API token.</li>
                <li>Navigate to ClientHunter Pro Settings, paste the token into the <strong className="text-zinc-200">APIFY_API_TOKEN</strong> card, and click Save.</li>
              </ol>

              <h3 id="openrouter-setup" className="text-base md:text-lg font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-primary">{"//"}</span> OpenRouter AI Key Setup
              </h3>
              <p className="text-zinc-400 text-sm">
                OpenRouter connects the portal to AI language models to qualify business leads and draft customized outreach text:
              </p>
              <ol className="list-decimal pl-5 space-y-2 text-zinc-400 text-sm">
                <li>Create an account at <a href="https://openrouter.ai" target="_blank" rel="noreferrer" className="text-primary hover:underline">openrouter.ai</a>.</li>
                <li>Go to <strong className="text-zinc-200">Account → API Keys</strong>, click <strong className="text-zinc-200">Create Key</strong>, and copy the generated key.</li>
                <li>Paste it into <strong className="text-zinc-200">OPENROUTER_API_KEY</strong> inside client settings.</li>
                <li>Configure your target model key inside Settings (e.g. `google/learnlm-2.0-flash-experimental` or similar fast models).</li>
              </ol>

              <h3 id="relevance-scorer" className="text-base md:text-lg font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-primary">{"//"}</span> Lead Qualification Scoring (0-100)
              </h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Once Google Maps results are pulled into the database, the system scores them programmatically from 0 to 100 to target high-intent prospects:
              </p>
              <ul className="space-y-1.5 text-xs md:text-sm text-zinc-400 list-disc pl-5 font-mono">
                <li><span className="text-zinc-200 font-sans">No Website listed</span>: <strong className="text-primary">+30 points</strong> (prospect needs web development)</li>
                <li><span className="text-zinc-200 font-sans">Contact info available (Email/Phone)</span>: <strong className="text-primary">+20 points</strong></li>
                <li><span className="text-zinc-200 font-sans">Reviews count &ge; 50</span>: <strong className="text-primary">+15 points</strong> (indicates an active, established business)</li>
                <li><span className="text-zinc-200 font-sans">Rating &ge; 4.0</span>: <strong className="text-primary">+10 points</strong> (good reputation)</li>
                <li><span className="text-zinc-200 font-sans">Social media links found</span>: <strong className="text-primary">+10 points</strong> (active online presence)</li>
                <li><span className="text-zinc-200 font-sans">Google Profile Unclaimed</span>: <strong className="text-primary">+10 points</strong></li>
              </ul>
              <p className="text-zinc-400 text-sm leading-relaxed mt-2">
                Leads with a total relevance score below the threshold (default: <strong className="text-zinc-200">60</strong>) are automatically filtered out to optimize your messaging and calling budget.
              </p>
            </div>
          </>
        );

      case 'outbound-channels':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-primary/10 border border-primary/30 text-[10px] text-primary font-mono select-none uppercase tracking-widest">
                Outbound Pipelines
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight leading-none uppercase font-display">
                3. Cold Outreach Channels Setup
              </h1>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans max-w-3xl">
                Configure your cold outreach channels to send personalized website mockups to prospects via Email and WhatsApp.
              </p>
            </div>

            <hr className="border-border/40 my-6" />

            <div className="space-y-6 font-sans">
              <h3 id="mailgun-config" className="text-base md:text-lg font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-primary">{"//"}</span> Mailgun Cold Email Integration
              </h3>
              <p className="text-zinc-400 text-sm">
                The portal sends personalized pitch emails using Mailgun. To link it:
              </p>
              <ol className="list-decimal pl-5 space-y-2 text-zinc-400 text-sm">
                <li>Create an account at <a href="https://mailgun.com" target="_blank" rel="noreferrer" className="text-primary hover:underline">mailgun.com</a>.</li>
                <li>Navigate to <strong className="text-zinc-200">Sending → Domains</strong> and retrieve your sandbox domain (e.g. `sandbox-xxx.mailgun.org`) or link your custom sending domain. Save this in `MAILGUN_DOMAIN` in settings.</li>
                <li>Go to API security settings, create a new sending API Key, copy it, and paste it into `MAILGUN_API_KEY`.</li>
              </ol>
              <InfoBox type="warning" title="Mailgun Sandbox Mode Warning">
                Mailgun sandbox accounts can only send emails to authorized recipient addresses that you manually input and verify. To email cold prospects directly, verify your custom domain and upgrade to a production sending tier.
              </InfoBox>

              <h3 id="whatsapp-modes" className="text-base md:text-lg font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-primary">{"//"}</span> WhatsApp Mode Configurations
              </h3>
              <p className="text-zinc-400 text-sm">
                The portal supports two WhatsApp sending modes based on the `WHATSAPP_MODE` parameter:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-2">
                <div className="p-3 border border-border/50 bg-zinc-950/40 rounded">
                  <strong className="text-white block uppercase tracking-wide text-xs mb-1">Mode: click_to_chat</strong>
                  Fully free, requiring zero integration. The Leads table will generate a direct wa.me message link containing the pre-filled AI pitch. Click it to open a manual chat thread in your browser.
                </div>
                <div className="p-3 border border-border/50 bg-zinc-950/40 rounded">
                  <strong className="text-white block uppercase tracking-wide text-xs mb-1">Mode: api (Meta Cloud API)</strong>
                  Fully automated cold dispatch. Requires a Meta Developer account, Phone Number ID (`WHATSAPP_PHONE_ID`), and API access token (`WHATSAPP_TOKEN`).
                </div>
              </div>

              <h3 id="vercel-previews" className="text-base md:text-lg font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-primary">{"//"}</span> Vercel Preview Mockup setup
              </h3>
              <p className="text-zinc-400 text-sm">
                The portal programmatically generates personalized mockup web designs for prospects and hosts them on Vercel. To configure:
              </p>
              <ol className="list-decimal pl-5 space-y-2 text-zinc-400 text-sm">
                <li>Create a personal token in your <a href="https://vercel.com/account/tokens" target="_blank" rel="noreferrer" className="text-primary hover:underline">Vercel account tokens page</a>, and save it in `VERCEL_TOKEN`.</li>
                <li>Create a static HTML project in Vercel, copy the project ID from Settings, and save it in `VERCEL_PROJECT_ID` in settings.</li>
              </ol>
            </div>
          </>
        );

      case 'voice-telephony':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-primary/10 border border-primary/30 text-[10px] text-primary font-mono select-none uppercase tracking-widest">
                Real-Time Audio
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight leading-none uppercase font-display">
                4. Voice Telephony Configuration
              </h1>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans max-w-3xl">
                Configure LiveKit WebRTC audio rooms, Vobiz SIP trunks, and Gemini API keys to handle outbound voice calling campaigns.
              </p>
            </div>

            <hr className="border-border/40 my-6" />

            <div className="space-y-6 font-sans">
              <h3 id="livekit-gemini" className="text-base md:text-lg font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-primary">{"//"}</span> LiveKit &amp; Gemini Voice Agents
              </h3>
              <p className="text-zinc-400 text-sm">
                Outbound voice calls use LiveKit to route WebRTC audio and Gemini Live to hold the conversation:
              </p>
              <ol className="list-decimal pl-5 space-y-2 text-zinc-400 text-sm">
                <li>Create a LiveKit Cloud account at <strong className="text-zinc-200">cloud.livekit.io</strong>. copy the server URL and API credentials from Project Settings, and paste them into `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` inside settings.</li>
                <li>Go to Google AI Studio, generate a Gemini API key, and paste it into `GOOGLE_API_KEY`. Make sure your account has access to the Multimodal Live API.</li>
              </ol>

              <h3 id="vobiz-sip" className="text-base md:text-lg font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-primary">{"//"}</span> Vobiz SIP Telephony Setup
              </h3>
              <p className="text-zinc-400 text-sm">
                Outbound calls are routed to public phone lines using the Vobiz SIP trunk provider:
              </p>
              <ol className="list-decimal pl-5 space-y-2 text-zinc-400 text-sm">
                <li>Sign up at <strong className="text-zinc-200">vobiz.ai</strong> and purchase a phone number (e.g. an Indian +91 caller ID).</li>
                <li>Navigate to SIP Trunks, retrieve your SIP Domain, Username, and Password, and paste them into `VOBIZ_SIP_DOMAIN`, `VOBIZ_USERNAME`, and `VOBIZ_PASSWORD`.</li>
                <li>Input your caller ID in `VOBIZ_OUTBOUND_NUMBER` (in E.164 format, e.g. `+919876543210`).</li>
                <li>Click <strong className="text-primary">SAVE VOICE CONFIG</strong>. Go to the Settings page, navigate to the Voice Telephony tab, and click the register trunk button to link Vobiz to your LiveKit room.</li>
              </ol>

              <h3 id="calcom-bookings" className="text-base md:text-lg font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-primary">{"//"}</span> Cal.com Calendar Booking
              </h3>
              <p className="text-zinc-400 text-sm">
                The AI voice agent can book appointments programmatically for interested prospects during active calls:
              </p>
              <ol className="list-decimal pl-5 space-y-2 text-zinc-400 text-sm">
                <li>Generate an API Key on <strong className="text-zinc-200">cal.com/settings/developer</strong> and save it in `CALCOM_API_KEY`.</li>
                <li>Create an event type (e.g., a 15-minute intro call), copy the event type ID from the URL, and save it in `CALCOM_EVENT_TYPE_ID`.</li>
                <li>Input your local timezone (e.g. `Asia/Kolkata`) in `CALCOM_TIMEZONE`.</li>
              </ol>
            </div>
          </>
        );

      case 'operation-workflows':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-primary/10 border border-primary/30 text-[10px] text-primary font-mono select-none uppercase tracking-widest">
                Operational Workflows
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight leading-none uppercase font-display">
                Operational User Guide
              </h1>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans max-w-3xl">
                A step-by-step walkthrough of running lead generation campaigns, messaging, and AI voice calls from your portal dashboard.
              </p>
            </div>

            <hr className="border-border/40 my-6" />

            <div className="space-y-6 font-sans">
              <div className="space-y-4">
                <div className="p-4 border border-border/50 bg-zinc-950/40 rounded flex items-start gap-4">
                  <div className="w-8 h-8 rounded bg-primary/10 border border-primary/30 flex items-center justify-center font-display text-primary font-bold shrink-0">1</div>
                  <div>
                    <strong className="text-white block uppercase tracking-wider mb-1 text-sm">Configure credentials</strong>
                    Verify that your database settings (`SUPABASE_URL` and `SUPABASE_KEY`) are saved. Ensure your OpenRouter, Apify, and Vercel tokens are configured.
                  </div>
                </div>

                <div className="p-4 border border-border/50 bg-zinc-950/40 rounded flex items-start gap-4">
                  <div className="w-8 h-8 rounded bg-primary/10 border border-primary/30 flex items-center justify-center font-display text-primary font-bold shrink-0">2</div>
                  <div>
                    <strong className="text-white block uppercase tracking-wider mb-1 text-sm">Launch search scraping</strong>
                    Go to the <strong className="text-zinc-200">Pipeline</strong> page, enter your business category (e.g. &quot;interior designer&quot;) and geographical target (e.g. &quot;Mumbai&quot;), and click <strong className="text-primary">Start Scraper</strong>. The Apify Maps actor will begin collecting business listings.
                  </div>
                </div>

                <div className="p-3 border-l-4 border-primary bg-primary/5 rounded-r text-xs text-zinc-400">
                  You can check the real-time progress of active campaigns directly on the Pipeline page.
                </div>

                <div className="p-4 border border-border/50 bg-zinc-950/40 rounded flex items-start gap-4">
                  <div className="w-8 h-8 rounded bg-primary/10 border border-primary/30 flex items-center justify-center font-display text-primary font-bold shrink-0">3</div>
                  <div>
                    <strong className="text-white block uppercase tracking-wider mb-1 text-sm">Manage qualified leads</strong>
                    Navigate to <strong className="text-zinc-200">Leads</strong>. Leads with a relevance score &ge; 60 are listed here. You can inspect their contact numbers, AI-generated pitches, and custom landing page preview links programmatically hosted on Vercel.
                  </div>
                </div>

                <div className="p-4 border border-border/50 bg-zinc-950/40 rounded flex items-start gap-4">
                  <div className="w-8 h-8 rounded bg-primary/10 border border-primary/30 flex items-center justify-center font-display text-primary font-bold shrink-0">4</div>
                  <div>
                    <strong className="text-white block uppercase tracking-wider mb-1 text-sm">Dispatch cold outreach</strong>
                    Send email campaigns via Mailgun or automated messages via Meta WhatsApp Cloud API. If in `click_to_chat` mode, click the WhatsApp action link in the Leads table to message prospects manually.
                  </div>
                </div>

                <div className="p-4 border border-border/50 bg-zinc-950/40 rounded flex items-start gap-4">
                  <div className="w-8 h-8 rounded bg-primary/10 border border-primary/30 flex items-center justify-center font-display text-primary font-bold shrink-0">5</div>
                  <div>
                    <strong className="text-white block uppercase tracking-wider mb-1 text-sm">Run AI voice calling campaigns</strong>
                    Navigate to <strong className="text-zinc-200">Voice → Campaigns</strong>. Click <strong className="text-zinc-200">Create Campaign</strong>, name your campaign, paste contact details, and click <strong className="text-primary">Run Campaign</strong>. The system dials prospects sequentially using your Vobiz number.
                  </div>
                </div>

                <div className="p-4 border border-border/50 bg-zinc-950/40 rounded flex items-start gap-4">
                  <div className="w-8 h-8 rounded bg-primary/10 border border-primary/30 flex items-center justify-center font-display text-primary font-bold shrink-0">6</div>
                  <div>
                    <strong className="text-white block uppercase tracking-wider mb-1 text-sm">Monitor CRM outcome data</strong>
                    Check <strong className="text-zinc-200">Call Logs</strong> to read transcripts, listen to call recordings, and view tags (e.g. `booked`, `no_answer`, `not_interested`). Review calendar bookings scheduled by the agent inside the <strong className="text-zinc-200">Appointments</strong> dashboard.
                  </div>
                </div>
              </div>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  const getActiveSectionHeadings = () => {
    switch (activeSection) {
      case 'intro':
        return [
          { id: 'how-it-works', text: 'Core Outreach' },
          { id: 'setup-steps-list', text: 'Onboarding Checklist' },
        ];
      case 'byok-setup':
        return [
          { id: 'create-supabase', text: 'A. Start Supabase' },
          { id: 'run-schema-sql', text: 'B. Run SQL Schema' },
          { id: 'input-keys', text: 'C. Link Credentials' },
        ];
      case 'scraping-ai':
        return [
          { id: 'apify-setup', text: 'Apify Maps Scraper' },
          { id: 'openrouter-setup', text: 'OpenRouter AI Key' },
          { id: 'relevance-scorer', text: 'Lead Scoring (0-100)' },
        ];
      case 'outbound-channels':
        return [
          { id: 'mailgun-config', text: 'Mailgun Cold Email' },
          { id: 'whatsapp-modes', text: 'WhatsApp Modes' },
          { id: 'vercel-previews', text: 'Vercel Previews' },
        ];
      case 'voice-telephony':
        return [
          { id: 'livekit-gemini', text: 'LiveKit & Gemini' },
          { id: 'vobiz-sip', text: 'Vobiz SIP Telephony' },
          { id: 'calcom-bookings', text: 'Cal.com Calendar' },
        ];
      default:
        return [];
    }
  };

  const activeHeadings = getActiveSectionHeadings();

  return (
    <div className="w-full flex flex-col font-sans relative pb-10">

      {/* ── HEADER ──────────────────────────────────────────────── */}
      <div className="flex items-end justify-between mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-wider text-foreground">
            USER HELP &amp; PORTAL DOCS
          </h1>
          <p className="mt-1 font-mono text-xs tracking-wide text-muted-foreground">
            ONBOARDING &amp; CONFIGURATION GUIDES
          </p>
        </div>
      </div>

      {/* ── TWO-COLUMN PANELS CONTAINER ─────────────────────────── */}
      <div className="w-full flex flex-col md:flex-row relative gap-6">

        {/* ── LEFT VERTICAL NAV (Card Panel) ─────────────────────── */}
        <aside className="w-full md:w-56 shrink-0 md:h-[calc(100vh-12rem)] select-none">
          <div className="border border-border/50 bg-zinc-950/40 rounded-lg p-4 space-y-4">
            {NAVIGATION.map((cat, catIdx) => (
              <div key={catIdx} className="space-y-1">
                <h5 className="text-[10px] font-bold font-display tracking-widest text-zinc-500 uppercase px-2">
                  {cat.title}
                </h5>
                <ul className="space-y-0.5 list-none pl-0">
                  {cat.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeSection === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          onClick={() => handleSectionChange(item.id)}
                          className={`
                            w-full flex items-center gap-2 px-2 py-1.5 rounded text-left transition-all group focus:outline-none text-xs
                            ${isActive
                              ? 'bg-primary/10 text-primary border-l border-primary font-bold'
                              : 'text-zinc-400 hover:text-white hover:bg-zinc-900/20'
                            }
                          `}
                        >
                          <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-primary' : 'text-zinc-500 group-hover:text-zinc-300'}`} />
                          <span className="truncate font-sans font-medium">
                            {item.title}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </aside>

        {/* ── CENTER MAIN CONTENT PANEL ───────────────────────────── */}
        <main className="flex-1 min-w-0 border border-border/50 bg-zinc-950/40 rounded-lg p-6 relative overflow-y-auto select-text">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15, ease: 'easeInOut' }}
              className="space-y-6"
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* ── RIGHT FLOATING TABLE OF CONTENTS ───────────────────── */}
        {activeHeadings.length > 0 && (
          <aside className="hidden xl:block w-44 shrink-0 select-none">
            <div className="border border-border/50 bg-zinc-950/40 rounded-lg p-4 space-y-3 sticky top-24">
              <h5 className="text-[9px] font-bold font-display tracking-widest text-zinc-500 uppercase px-1">
                ON THIS PAGE
              </h5>
              <ul className="space-y-1 list-none pl-0">
                {activeHeadings.map((heading) => (
                  <li key={heading.id}>
                    <button
                      onClick={() => {
                        const el = document.getElementById(heading.id);
                        if (el) {
                          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }}
                      className="w-full text-left text-[11px] text-zinc-400 hover:text-primary transition-colors py-0.5 px-1.5 rounded hover:bg-zinc-900/10 focus:outline-none flex items-center gap-1"
                    >
                      <ChevronRight className="w-2.5 h-2.5 text-zinc-600 shrink-0" />
                      <span className="truncate font-sans font-medium">{heading.text}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        )}

      </div>
    </div>
  );
}
