'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Phone,
  BookOpen,
  Settings,
  Cpu,
  Layers,
  Terminal,
  ArrowRight,
  Check,
  Copy,
  ChevronRight,
  Menu,
  X,
  Server,
  Database,
  Shield,
  Zap,
  Sparkles,
  Calendar,
  Mail,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowUpRight
} from 'lucide-react';

// ── Custom Styled Components ─────────────────────────────────

interface CodeBlockProps {
  code: string;
  language: string;
}

const CodeBlock = ({ code, language }: CodeBlockProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const highlightLine = (line: string, index: number) => {
    if (!line.trim()) return <div key={index}>&nbsp;</div>;

    if (language === 'env') {
      if (line.startsWith('#')) return <div key={index} className="text-zinc-500 font-mono">{line}</div>;
      const eqIdx = line.indexOf('=');
      if (eqIdx !== -1) {
        const key = line.substring(0, eqIdx);
        const val = line.substring(eqIdx);
        return (
          <div key={index} className="font-mono">
            <span className="text-amber-500 font-medium">{key}</span>
            <span className="text-emerald-400 font-semibold">{val}</span>
          </div>
        );
      }
    }

    if (language === 'bash' || language === 'powershell') {
      if (line.startsWith('#')) return <div key={index} className="text-zinc-500 font-mono">{line}</div>;
      return (
        <div key={index} className="font-mono">
          {line.split(' ').map((word, wIdx) => {
            const isCmd = ['cd', 'pnpm', 'pip', 'python', 'uvicorn', 'docker', 'git', 'docker-compose'].includes(word.replace(/[&;]/g, ''));
            const isArg = word.startsWith('-') || word.startsWith('--');
            return (
              <span
                key={wIdx}
                className={isCmd ? 'text-amber-500 font-bold' : isArg ? 'text-cyan-400 font-semibold' : 'text-zinc-100'}
              >
                {word}{' '}
              </span>
            );
          })}
        </div>
      );
    }

    // Default plain text formatting
    return <div key={index} className="font-mono text-zinc-100">{line}</div>;
  };

  return (
    <div className="relative border border-zinc-800 bg-zinc-950/80 rounded-md font-mono text-xs md:text-sm overflow-hidden mb-6 shadow-[0_0_20px_rgba(0,0,0,0.4)]">
      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-900 bg-zinc-900/50 backdrop-blur-sm select-none">
        <span className="text-xs text-zinc-500 font-bold tracking-widest uppercase font-sans flex items-center gap-1.5">
          <Terminal className="w-3.5 h-3.5 text-amber-500/80" />
          {language}
        </span>
        <button
          onClick={handleCopy}
          className="text-xs text-zinc-400 hover:text-amber-500 active:scale-95 transition-all flex items-center gap-1.5 focus:outline-none"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400 animate-scale" />
              <span className="text-emerald-400 font-medium">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Code</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto select-text scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
        <code>
          {code.trim().split('\n').map((line, idx) => highlightLine(line, idx))}
        </code>
      </pre>
    </div>
  );
};

interface InfoBoxProps {
  children: React.ReactNode;
  type?: 'info' | 'warning' | 'arch';
  title?: string;
}

const InfoBox = ({ children, type = 'info', title }: InfoBoxProps) => {
  const borderClass =
    type === 'warning'
      ? 'border-amber-500 bg-amber-950/10 shadow-[0_0_15px_rgba(245,158,11,0.05)]'
      : type === 'arch'
      ? 'border-emerald-500 bg-emerald-950/10 shadow-[0_0_15px_rgba(16,185,129,0.05)]'
      : 'border-zinc-700 bg-zinc-900/20 shadow-[0_0_15px_rgba(255,255,255,0.02)]';

  const prefixColor =
    type === 'warning' ? 'text-amber-500' : type === 'arch' ? 'text-emerald-400' : 'text-zinc-400';

  const tag = type === 'warning' ? 'SYSTEM_WARNING' : type === 'arch' ? 'ARCH_NOTE' : 'SYSTEM_NOTE';

  return (
    <div className={`p-4 border-l-4 rounded-r bg-zinc-950/40 border-y border-r border-zinc-900/40 relative overflow-hidden mb-6 ${borderClass}`}>
      {/* Background grid line emulation inside info boxes */}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:100%_4px] pointer-events-none" />
      <div className="flex items-center gap-2 mb-2 select-none relative z-10">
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
      { id: 'intro', title: 'Introduction', icon: BookOpen },
      { id: 'requirements', title: 'System Requirements', icon: Server },
      { id: 'quickstart', title: 'Quick Start Guide', icon: Zap },
      { id: 'usage-guide', title: 'User Guide (How to Use)', icon: Sparkles },
    ],
  },
  {
    title: 'Configuration',
    items: [
      { id: 'env-vars', title: 'Environment Variables', icon: Settings },
      { id: 'byok-settings', title: 'SaaS Settings (BYOK)', icon: Database },
      { id: 'whatsapp-mode', title: 'WhatsApp Integration', icon: MessageSquare },
    ],
  },
  {
    title: 'Architecture',
    items: [
      { id: 'architecture-overview', title: 'Topology & Network', icon: Layers },
    ],
  },
  {
    title: 'Core Platform Roles',
    items: [
      { id: 'scraping-role', title: 'Google Maps Scraper', icon: Terminal },
      { id: 'scoring-role', title: 'AI Scoring Engine', icon: Cpu },
      { id: 'preview-role', title: 'Vercel Preview Deployer', icon: Sparkles },
      { id: 'outbound-role', title: 'Cold Outreach Channels', icon: Mail },
      { id: 'voice-role', title: 'AI Voice Calling', icon: Phone },
    ],
  },
];

// ── Page Main Component ───────────────────────────────────────

export default function DocsPage() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState('intro');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Set page title depending on active section
  useEffect(() => {
    const flatItems = NAVIGATION.flatMap(cat => cat.items);
    const matched = flatItems.find(i => i.id === activeSection);
    if (matched) {
      document.title = `${matched.title} | ClientHunter Pro Docs`;
    }
  }, [activeSection]);

  const handleSectionChange = (id: string) => {
    setActiveSection(id);
    setIsMobileSidebarOpen(false);
    // Smooth scroll to top of content
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── Render Content Sections ─────────────────────────────────

  const renderContent = () => {
    switch (activeSection) {
      case 'intro':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-500 font-mono select-none uppercase tracking-widest">
                System Overview
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-none uppercase font-display bg-gradient-to-r from-white via-zinc-100 to-amber-500/90 bg-clip-text text-transparent">
                Introduction
              </h1>
              <p className="text-zinc-400 text-base md:text-lg leading-relaxed font-sans max-w-3xl">
                ClientHunter Pro is a multi-tenant, SaaS-ready lead-generation, qualification, and automated outbound cold calling portal. Designed for agency founders, freelancers, and growth consultants, it operates on a privacy-first, stateless database architecture.
              </p>
            </div>

            <hr className="border-zinc-900 my-8" />

            <div className="space-y-6">
              <h3 id="core-philosophy" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-amber-500">{"//"}</span> Core Outreach Concept
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                Traditional cold outreach averages dismal reply rates because it relies on generic pitches: 
                <span className="text-zinc-300 italic font-mono block my-2 px-4 py-2 border-l border-zinc-800 bg-zinc-950/40 rounded">&quot;We build web designs, would you like a call?&quot;</span>
                ClientHunter Pro flips this script. It scrapes local businesses, qualifies them, generates an AI-tailored outreach copy, and builds a working, programmatically customized website preview. The outbound email or WhatsApp says:
                <span className="text-amber-500/90 italic font-mono block my-2 px-4 py-2 border-l border-amber-500/30 bg-zinc-950/40 rounded">&quot;Here is a custom website layout we designed for your brand: [Vercel Preview Link]&quot;</span>
                By combining this highly tailored preview link with a real-time conversational AI follow-up phone call, client conversion rates improve significantly.
              </p>

              <InfoBox type="info" title="Dual-Stage Automation Pipeline">
                The platform is divided into two operational pipelines: 
                <strong> Stage 1 Outreach Pipeline</strong> (Scrape → Score → Message Draft → Vercel Preview Deploy → WhatsApp/Email Dispatch) and 
                <strong> Stage 2 Voice Pipeline</strong> (Campaign Dispatch → WebRTC Room → Gemini Live AI Assistant → Outbound SIP Telephony → Cal.com appointment booking).
              </InfoBox>

              <h3 id="architectural-privacy" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Stateless Privacy-First Model
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                To function safely as a SaaS framework, ClientHunter Pro utilizes a decoupled <strong>Bring-Your-Own-Keys (BYOK)</strong> database model. The central admin server manages profiles, waitlists, and usage logs. Users register their private operational data (leads, templates, voice logs) and API keys (Apify, OpenRouter, Vercel, Mailgun, LiveKit, Vobiz) in their private, isolated Supabase project. The backend loads credentials stateless on a per-request basis, ensuring user security.
              </p>
            </div>
          </>
        );

      case 'requirements':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-500 font-mono select-none uppercase tracking-widest">
                Dependencies
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-none uppercase font-display bg-gradient-to-r from-white via-zinc-100 to-amber-500/90 bg-clip-text text-transparent">
                System Requirements
              </h1>
              <p className="text-zinc-400 text-base md:text-lg leading-relaxed font-sans max-w-3xl">
                Before attempting to spin up the ClientHunter Pro local console, ensure your workstation meets the following runtime environment dependencies.
              </p>
            </div>

            <hr className="border-zinc-900 my-8" />

            <div className="space-y-6">
              <h3 id="workstation-specs" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-amber-500">{"//"}</span> Workstation Runtimes
              </h3>
              <ul className="space-y-3 font-sans text-sm md:text-base text-zinc-400 list-none pl-0">
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-zinc-200">Node.js (v18.0.0 or higher)</strong> — Required to compile and run the Next.js 15 App Router web client.
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-zinc-200">pnpm (v9.0.0 or higher)</strong> — Used as the JavaScript package manager to compile hard-linked dependencies.
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-zinc-200">Python (v3.11.0 or higher)</strong> — Required to run the FastAPI server backend and Python LiveKit Agent Workers.
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-zinc-200">Docker (Desktop/Engine)</strong> — Recommended for production container orchestration via Docker Compose.
                  </div>
                </li>
              </ul>

              <h3 id="database-instances" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Required Databases
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                The unified portal connects to two independent PostgreSQL databases managed by Supabase:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
                <div className="p-4 border border-zinc-800 bg-zinc-950/40 rounded">
                  <div className="flex items-center gap-2 mb-2">
                    <Database className="w-4 h-4 text-amber-500" />
                    <span className="text-xs uppercase font-bold tracking-wider text-white font-display">1. Central Admin Supabase</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Holds auth logins, waitlist registrations, approved accounts list, usage telemetry, and security logs. Owned by the system host.
                  </p>
                </div>
                <div className="p-4 border border-zinc-800 bg-zinc-950/40 rounded">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs uppercase font-bold tracking-wider text-white font-display">2. User BYOK Supabase</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                    Independent DB provided by individual users. Contains leads list, campaign runs, templates, calls list, and encrypted settings keys.
                  </p>
                </div>
              </div>

              <h3 id="third-party-integrations" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Third-Party Service Credentials
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                To unlock complete functionality across scraping, message generation, template previewing, and voice calls, users need credentials for:
              </p>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-xs md:text-sm font-mono text-zinc-400 list-disc pl-5">
                <li><span className="text-zinc-200 font-sans">Apify Console</span> (Maps scraper credit)</li>
                <li><span className="text-zinc-200 font-sans">OpenRouter account</span> (AI Text Generation)</li>
                <li><span className="text-zinc-200 font-sans">Vercel developer token</span> (Web Preview deployments)</li>
                <li><span className="text-zinc-200 font-sans">Mailgun sandbox</span> (Cold Outreach Email)</li>
                <li><span className="text-zinc-200 font-sans">Meta Developer account</span> (WhatsApp Cloud API integration)</li>
                <li><span className="text-zinc-200 font-sans">LiveKit Cloud account</span> (WebRTC Rooms connectivity)</li>
                <li><span className="text-zinc-200 font-sans">Vobiz Dashboard</span> (India SIP trunks connection)</li>
                <li><span className="text-zinc-200 font-sans">Cal.com API key</span> (Appointment calendar synchronization)</li>
              </ul>
            </div>
          </>
        );

      case 'quickstart':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-500 font-mono select-none uppercase tracking-widest">
                Deployment Guide
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-none uppercase font-display bg-gradient-to-r from-white via-zinc-100 to-amber-500/90 bg-clip-text text-transparent">
                Quick Start Guide
              </h1>
              <p className="text-zinc-400 text-base md:text-lg leading-relaxed font-sans max-w-3xl">
                Follow this step-by-step terminal execution guide to boot both the Next.js 15 UI and the Python FastAPI backend systems.
              </p>
            </div>

            <hr className="border-zinc-900 my-8" />

            <div className="space-y-6">
              <h3 id="step-1-cloning" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-amber-500">{"//"}</span> Step 1: Clone Repository & Setup Structure
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                First, clone the project files and check that the folder hierarchy contains both the frontend web console and Python backend core folders.
              </p>
              <CodeBlock
                code={`# Clone the repository\ngit clone https://github.com/your-org/clienthunter-pro.git\ncd clienthunter-pro`}
                language="bash"
              />

              <h3 id="step-2-frontend" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Step 2: Initialize & Start Frontend UI
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                Open a new terminal shell, navigate to the `frontend/` folder, configure environment files (see Configuration guide), install package dependencies, and boot the web dev server on port `3000`.
              </p>
              <CodeBlock
                code={`# Navigate to frontend\ncd frontend\n\n# Install packages with pnpm\npnpm install\n\n# Boot Next.js in development mode\npnpm run dev`}
                language="powershell"
              />
              <p className="text-xs text-zinc-500 font-mono">
                The user portal is now running at: <span className="text-amber-500">http://localhost:3000</span>
              </p>

              <h3 id="step-3-backend" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Step 3: Initialize & Start FastAPI Server
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                Open a second terminal shell, navigate to the backend folder (`Backend/LIvekitAIVoice`), install dependencies, configure the backend `.env` variables, and start the FastAPI server on port `8000` using `uvicorn`.
              </p>
              <CodeBlock
                code={`# Navigate to backend folder\ncd Backend/LIvekitAIVoice\n\n# Install Python requirements\npip install -r requirements.txt\n\n# Start FastAPI server on port 8000\nuvicorn server:app --host 0.0.0.0 --port 8000 --reload`}
                language="powershell"
              />
              <p className="text-xs text-zinc-500 font-mono">
                The FastAPI web server is now running at: <span className="text-amber-500">http://localhost:8000</span>
              </p>

              <h3 id="step-4-agent" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Step 4: Launch LiveKit Agent Worker
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                The voice calling system requires the LiveKit Agent Worker script to run in the background to handle RTC rooms and Gemini connections. Open a third terminal shell, navigate to the backend directory, and launch the worker agent.
              </p>
              <CodeBlock
                code={`# Navigate to backend folder\ncd Backend/LIvekitAIVoice\n\n# Start the LiveKit agent process\npython agent.py start`}
                language="powershell"
              />

              <InfoBox type="arch" title="Development Proxy Configuration">
                The frontend Next.js dev server has custom rewrite rules defined in `next.config.ts`. All client requests targeted towards `/pipeline-api/*` and `/voice-api/*` are dynamically proxied back to the local FastAPI port `8000` without hitting CORS barriers.
              </InfoBox>
            </div>
          </>
        );

      case 'usage-guide':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-500 font-mono select-none uppercase tracking-widest">
                User Guide
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-none uppercase font-display bg-gradient-to-r from-white via-zinc-100 to-amber-500/90 bg-clip-text text-transparent">
                User Guide &amp; Portal Workflows
              </h1>
              <p className="text-zinc-400 text-base md:text-lg leading-relaxed font-sans max-w-3xl">
                A step-by-step walkthrough of how to operate ClientHunter Pro to acquire, qualify, and outreach local business leads.
              </p>
            </div>

            <hr className="border-zinc-900 my-8" />

            <div className="space-y-6">
              <h3 id="use-step-1" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-amber-500">{"//"}</span> 1. Access settings and input keys
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                Navigate to the <strong className="text-zinc-200">Settings Page</strong> via the sidebar. In the dashboard settings tab, provide your individual API keys (Apify token, OpenRouter key, Vercel access token, and Mailgun/Meta keys). The backend stores these securely inside your private user project database and handles execution state statelessly.
              </p>

              <h3 id="use-step-2" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> 2. Define Category &amp; Location targeting
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                Navigate to the <strong className="text-zinc-200">Outreach Pipeline Page</strong>. Enter your search query:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-sm text-zinc-400 font-sans">
                <li><strong className="text-zinc-200">Business Category</strong>: e.g. &quot;interior designer&quot;, &quot;dental clinic&quot;, &quot;boutique hotel&quot;</li>
                <li><strong className="text-zinc-200">Geographical Location</strong>: e.g. &quot;Mumbai&quot;, &quot;Berlin&quot;, &quot;New York&quot;</li>
              </ul>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans mt-2">
                Click <strong className="text-amber-500">Start Scraper</strong>. This initiates Apify Google Maps Actor crawler tasks to extract matching profiles.
              </p>

              <h3 id="use-step-3" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> 3. Monitor Stage Progress
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                Watch progress indicators update in real-time as leads flow through the automation stages:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-center text-xs font-mono my-4">
                <div className="p-2 border border-zinc-800 bg-zinc-950/40 rounded">
                  <span className="text-zinc-500 block uppercase mb-1">Step 1</span>
                  <span className="text-amber-500 font-bold">Scraping</span>
                </div>
                <div className="p-2 border border-zinc-800 bg-zinc-950/40 rounded">
                  <span className="text-zinc-500 block uppercase mb-1">Step 2</span>
                  <span className="text-amber-500 font-bold">Relevance Scoring</span>
                </div>
                <div className="p-2 border border-zinc-800 bg-zinc-950/40 rounded">
                  <span className="text-zinc-500 block uppercase mb-1">Step 3</span>
                  <span className="text-amber-500 font-bold">Preview Deploying</span>
                </div>
                <div className="p-2 border border-zinc-800 bg-zinc-950/40 rounded">
                  <span className="text-zinc-500 block uppercase mb-1">Step 4</span>
                  <span className="text-amber-500 font-bold">Outbound Dispatch</span>
                </div>
              </div>

              <h3 id="use-step-4" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> 4. Review qualified leads
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                Navigate to the <strong className="text-zinc-200">Leads Dashboard</strong> page. You will see a qualified table containing leads that passed the score threshold (score &ge; 60). You can inspect:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-sm text-zinc-400 font-sans">
                <li>Google Maps metadata (ratings, review counts, coordinates).</li>
                <li>The AI-drafted outreach message copies tailored to their business rating.</li>
                <li>programmatic Vercel-hosted landing previews (`preview_url`).</li>
              </ul>

              <h3 id="use-step-5" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> 5. Manual or Automated outreach campaigns
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                Choose between outbound channels:
              </p>
              <ul className="space-y-3 font-sans text-xs md:text-sm text-zinc-400 list-none pl-0">
                <li className="p-3 border border-zinc-900 bg-zinc-950/40 rounded">
                  <strong className="text-white block uppercase tracking-wide text-xs mb-1">Cold outreach messages</strong>
                  If `WHATSAPP_MODE` is `click_to_chat`, click wa.me links to send drafts manually. If set to `api`, they are dispatched automatically via Meta Cloud WhatsApp.
                </li>
                <li className="p-3 border border-zinc-900 bg-zinc-950/40 rounded">
                  <strong className="text-white block uppercase tracking-wide text-xs mb-1">AI Voice campaigns</strong>
                  Navigate to `/voice/campaigns`, compile a campaign queue from lead entries, set schedules, configure call pacing delays, and click &quot;Run Campaign&quot; to initiate WebRTC/SIP outbound dial campaigns.
                </li>
              </ul>

              <h3 id="use-step-6" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> 6. Manage Appointments &amp; Transcripts
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                Read call recordings, transcripts, and tagged CRM summaries on the <strong className="text-zinc-200">Call Logs</strong> dashboard. Review bookings made automatically by the Gemini AI Agent inside the <strong className="text-zinc-200">Appointments Calendar</strong> panel.
              </p>
            </div>
          </>
        );

      case 'env-vars':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-500 font-mono select-none uppercase tracking-widest">
                Local Config
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-none uppercase font-display bg-gradient-to-r from-white via-zinc-100 to-amber-500/90 bg-clip-text text-transparent">
                Environment Variables
              </h1>
              <p className="text-zinc-400 text-base md:text-lg leading-relaxed font-sans max-w-3xl">
                ClientHunter Pro separates configuration variables between the frontend `.env.local` file and the backend environment `.env` settings.
              </p>
            </div>

            <hr className="border-zinc-900 my-8" />

            <div className="space-y-6">
              <h3 id="frontend-env" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-amber-500">{"//"}</span> Frontend Environment Configuration
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans font-sans">
                Create a `frontend/.env.local` file to hold Supabase authority credentials. This credentials file governs user auth logins, waitlists management, and administrative logs.
              </p>
              <CodeBlock
                code={`# Central Admin Supabase Credentials\nNEXT_PUBLIC_ADMIN_SUPABASE_URL=https://your-admin-project.supabase.co\nNEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...\nADMIN_SUPABASE_SERVICE_KEY=your-admin-service-role-key-bypass-rls\nNEXT_PUBLIC_ADMIN_EMAIL=admin@clienthunterpro.com\n\n# User BYOK Supabase Configuration (Default/Fallback fallback value)\nNEXT_PUBLIC_SUPABASE_URL=https://your-user-project.supabase.co\nNEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...\nSUPABASE_SERVICE_KEY=your-user-service-role-key\n\n# Backend operational proxy connection endpoint\nNEXT_PUBLIC_VOICE_BACKEND_URL=http://localhost:8000`}
                language="env"
              />

              <h3 id="backend-env" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Backend Environment Configuration
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                Create a `Backend/LIvekitAIVoice/.env` file. These values are used to authenticate LiveKit Room triggers, SIP dialing networks, and the Google Gemini voice pipeline.
              </p>
              <CodeBlock
                code={`# LiveKit Cloud Gateway\nLIVEKIT_URL=wss://your-project.livekit.cloud\nLIVEKIT_API_KEY=APIxxxxxxxxxxxxxxxxx\nLIVEKIT_API_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx\n\n# Google Gemini API\nGOOGLE_API_KEY=AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx\nGEMINI_MODEL=gemini-3.1-flash-live-preview\nGEMINI_TTS_VOICE=Aoede\nUSE_GEMINI_REALTIME=true\n\n# Vobiz SIP Trunk Configuration\nVOBIZ_SIP_DOMAIN=xxxxxxxx.sip.vobiz.ai\nVOBIZ_USERNAME=your_username\nVOBIZ_PASSWORD=your_password\nVOBIZ_OUTBOUND_NUMBER=+919876543210\nOUTBOUND_TRUNK_ID=ST_xxxxxxxxxxxxxxxx\n\n# Central Admin Supabase Link (Service role for usage sync)\nSUPABASE_URL=https://your-admin-project.supabase.co\nSUPABASE_SERVICE_KEY=eyJhbGciOi...`}
                language="env"
              />

              <InfoBox type="warning" title="Security Warning & Best Practices">
                <div className="flex items-start gap-2.5">
                  <Shield className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    Ensure neither `frontend/.env.local` nor `Backend/LIvekitAIVoice/.env` are committed to public version control. Both are added to project `.gitignore` patterns. The backend relies on the high-privilege <strong>SUPABASE_SERVICE_KEY</strong> to bypass Row Level Security policies to track global telemetry.
                  </span>
                </div>
              </InfoBox>
            </div>
          </>
        );

      case 'byok-settings':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-500 font-mono select-none uppercase tracking-widest">
                SaaS Config
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-none uppercase font-display bg-gradient-to-r from-white via-zinc-100 to-amber-500/90 bg-clip-text text-transparent">
                SaaS Settings (BYOK)
              </h1>
              <p className="text-zinc-400 text-base md:text-lg leading-relaxed font-sans max-w-3xl">
                ClientHunter Pro secures operational credentials by shifting them to a user-owned database model (Bring Your Own Keys).
              </p>
            </div>

            <hr className="border-zinc-900 my-8" />

            <div className="space-y-6">
              <h3 id="byok-pattern" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-amber-500">{"//"}</span> Bring-Your-Own-Keys Concept
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans font-sans">
                Instead of storing api tokens (Apify, OpenRouter, Mailgun, Vercel) on the central server where they could get compromised, the client console stores them in a secure `settings` table inside the user&apos;s personal Supabase database. During background pipeline operations, these settings are fetched dynamically and passed statelessly as payload configurations, keeping the server databases isolated and fully compliant with data privacy frameworks.
              </p>

              <h3 id="settings-keys" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Configurable Settings Reference
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                The user&apos;s Supabase `settings` table contains key-value pairs mapping to the following definitions:
              </p>

              <div className="overflow-x-auto border border-zinc-800 rounded bg-zinc-950/20 my-4 select-text">
                <table className="w-full text-left border-collapse text-xs md:text-sm font-sans">
                  <thead>
                    <tr className="border-b border-zinc-800 bg-zinc-900/50 text-zinc-300 font-bold uppercase tracking-wider">
                      <th className="p-3">Variable Key</th>
                      <th className="p-3">Sensitivity</th>
                      <th className="p-3">Primary Purpose</th>
                      <th className="p-3">Default Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-900 text-zinc-400 font-mono">
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">APIFY_API_TOKEN</td>
                      <td className="p-3 text-amber-500">Sensitive</td>
                      <td className="p-3 font-sans">Used to scrape Google Maps business profiles.</td>
                      <td className="p-3">N/A</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">OPENROUTER_API_KEY</td>
                      <td className="p-3 text-amber-500">Sensitive</td>
                      <td className="p-3 font-sans">Used to score leads and draft custom Cold Outreach messages.</td>
                      <td className="p-3">N/A</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">OPENROUTER_MODEL</td>
                      <td className="p-3 text-zinc-500">Public</td>
                      <td className="p-3 font-sans">Target LLM used in lead scoring and content creation.</td>
                      <td className="p-3 text-[10px]">google/learnlm-2.0-flash-experimental</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">VERCEL_TOKEN</td>
                      <td className="p-3 text-amber-500">Sensitive</td>
                      <td className="p-3 font-sans">Used to deploy custom client landing previews programmatically.</td>
                      <td className="p-3">N/A</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">VERCEL_PROJECT_ID</td>
                      <td className="p-3 text-zinc-500">Public</td>
                      <td className="p-3 font-sans">The project target container under the Vercel workspace.</td>
                      <td className="p-3">N/A</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">MAILGUN_API_KEY</td>
                      <td className="p-3 text-amber-500">Sensitive</td>
                      <td className="p-3 font-sans">Used by the outreach scheduler to fire custom emails.</td>
                      <td className="p-3">N/A</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">MAILGUN_DOMAIN</td>
                      <td className="p-3 text-zinc-500">Public</td>
                      <td className="p-3 font-sans">The sender sandbox or customized subdomain.</td>
                      <td className="p-3">N/A</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">WHATSAPP_MODE</td>
                      <td className="p-3 text-zinc-500">Public</td>
                      <td className="p-3 font-sans">Switch for WhatsApp messaging modes.</td>
                      <td className="p-3">click_to_chat</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">WHATSAPP_TOKEN</td>
                      <td className="p-3 text-amber-500">Sensitive</td>
                      <td className="p-3 font-sans">Meta WhatsApp API token (only if mode is set to &apos;api&apos;).</td>
                      <td className="p-3">N/A</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">WHATSAPP_PHONE_ID</td>
                      <td className="p-3 text-zinc-500">Public</td>
                      <td className="p-3 font-sans">Meta WhatsApp phone number ID.</td>
                      <td className="p-3">N/A</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">OUTBOUND_DELAY_MS</td>
                      <td className="p-3 text-zinc-500">Public</td>
                      <td className="p-3 font-sans">Interval between cold messaging calls to prevent spam bans.</td>
                      <td className="p-3">30000</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">PREVIEW_SCORE_THRESHOLD</td>
                      <td className="p-3 text-zinc-500">Public</td>
                      <td className="p-3 font-sans">Minimum score required to deploy a client preview.</td>
                      <td className="p-3">60</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </>
        );

      case 'whatsapp-mode':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-500 font-mono select-none uppercase tracking-widest">
                Outbound Channels
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-none uppercase font-display bg-gradient-to-r from-white via-zinc-100 to-amber-500/90 bg-clip-text text-transparent">
                WhatsApp Integration
              </h1>
              <p className="text-zinc-400 text-base md:text-lg leading-relaxed font-sans max-w-3xl">
                ClientHunter Pro supports two distinct workflow modes for Cold WhatsApp Outreach, toggleable via settings variables.
              </p>
            </div>

            <hr className="border-zinc-900 my-8" />

            <div className="space-y-6">
              <h3 id="routing-modes" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-amber-500">{"//"}</span> WhatsApp Integration Modes
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                The behavior of the outbound pipeline is determined by the value of the `WHATSAPP_MODE` settings parameter:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
                <div className="p-4 border border-zinc-800 bg-zinc-950/40 rounded">
                  <div className="flex items-center gap-2 mb-2 select-none">
                    <MessageSquare className="w-4 h-4 text-amber-500" />
                    <span className="text-xs uppercase font-bold tracking-wider text-white font-display">Mode: click_to_chat</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans mb-3">
                    <strong>Fully free and zero setup.</strong> The pipeline generates static wa.me URLs with pre-filled message text containing preview links. These show up as click triggers on the Leads dashboard, allowing users to initiate WhatsApp threads manually from the browser.
                  </p>
                </div>
                <div className="p-4 border border-zinc-800 bg-zinc-950/40 rounded">
                  <div className="flex items-center gap-2 mb-2 select-none">
                    <Zap className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs uppercase font-bold tracking-wider text-white font-display">Mode: api (Automated)</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed font-sans mb-3">
                    <strong>Fully automated cold dispatch.</strong> Uses official Meta WhatsApp Cloud API credentials. The background orchestrator automatically sends text payloads to qualified business numbers with no manual interaction.
                  </p>
                </div>
              </div>

              <h3 id="meta-setup" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Setting up Meta API Integration
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                To unlock automated WhatsApp dispatching:
              </p>
              <ol className="space-y-3 text-sm text-zinc-400 list-decimal pl-5 font-sans">
                <li>Register a Developer account at <span className="text-zinc-200 font-mono">developers.facebook.com</span>.</li>
                <li>Create a Business App and bind the WhatsApp Product wrapper.</li>
                <li>Verify your outbound Phone Number and retrieve the <strong>Phone Number ID</strong>.</li>
                <li>Generate a permanent System User token with `whatsapp_business_messaging` permissions to populate your `WHATSAPP_TOKEN`.</li>
                <li>Configure the messaging webhook listener back to the FastAPI `/api/pipeline/webhook/whatsapp` endpoint to track delivery reports.</li>
              </ol>

              <InfoBox type="warning" title="Pacing Delays & Rate Limitations">
                To prevent Meta from flagging outbound numbers for spam, ensure `OUTBOUND_DELAY_MS` is set to at least <strong>30000</strong> (30 seconds). Automated dispatch runs sequentially with throttling.
              </InfoBox>
            </div>
          </>
        );

      case 'architecture-overview':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-500 font-mono select-none uppercase tracking-widest">
                Topology
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-none uppercase font-display bg-gradient-to-r from-white via-zinc-100 to-amber-500/90 bg-clip-text text-transparent">
                Topology & Network
              </h1>
              <p className="text-zinc-400 text-base md:text-lg leading-relaxed font-sans max-w-3xl">
                ClientHunter Pro features a highly optimized network architecture that connects Next.js, FastAPI, and Supabase.
              </p>
            </div>

            <hr className="border-zinc-900 my-8" />

            <div className="space-y-6">
              <h3 id="network-topology" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-amber-500">{"//"}</span> System Topology Diagram
              </h3>
              <CodeBlock
                code={`┌──────────────────────────────────────────────────────────────────────────┐\n│                     CLIENTHUNTER PRO — UNIFIED ARCHITECTURE              │\n│                                                                          │\n│  STAGE 1: LEAD OUTREACH PIPELINE (Python/FastAPI)                       │\n│  Scraper ➔ AI Scorer ➔ HTML Preview ➔ Outbound (Email/WhatsApp)          │\n│  All running in Backend/LIvekitAIVoice/ (No Vercel timeout limits)       │\n│                                                                          │\n│  STAGE 2: AI VOICE CALLING (Python/FastAPI)                              │\n│  Campaign Manager ➔ LiveKit Room ➔ Gemini Live AI ➔ SIP/PSTN (Vobiz)     │\n│                                                                          │\n│  FRONTEND (Next.js 15 + Tailwind CSS v4)                                 │\n│  ┌─────────────────────────────────────────────────────────────┐        │\n│  │  Marketing Landing & Waitlist signup                         │        │\n│  │  Admin panel: manages registrations, approvals & usage       │        │\n│  │  Client Dashboard: manages leads, campaigns & voice tools    │        │\n│  │  Proxy paths: /pipeline-api/* & /voice-api/* ➔ backend:8000  │        │\n│  └─────────────────────────────────────────────────────────────┘        │\n│                                                                          │\n│                       DECOUPLED DATABASE SYSTEMS                         │\n│  ┌─────────────────────────────────┐   ┌───────────────────────────────┐ │\n│  │    ADMIN SUPABASE (Central)     │   │     USER SUPABASE (BYOK)      │ │\n│  │  • user_profiles                │   │  • leads                      │ │\n│  │  • waitlist_submissions         │   │  • campaigns                  │ │\n│  │  • user_usage (usage tracking)  │   │  • call_logs / appointments   │ │\n│  │  • admin_actions_log            │   │  • settings (BYOK keys)       │ │\n│  └─────────────────────────────────┘   └───────────────────────────────┘ │\n└──────────────────────────────────────────────────────────────────────────┘`}
                language="plain"
              />

              <h3 id="proxy-rewrites" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Proxy API Routing (next.config.ts)
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                Next.js dev ports (`:3000`) and FastAPI (`:8000`) bypass browser CORS restrictions via rewrite configurations. The frontend Next.js server proxies requests through routes defined in `next.config.ts`:
              </p>
              <CodeBlock
                code={`import type { NextConfig } from 'next';\n\nconst rawUrl = process.env.NEXT_PUBLIC_VOICE_BACKEND_URL || 'http://localhost:8000';\nconst VOICE_BACKEND_URL = rawUrl.replace(/\\/$/, '');\n\nconst nextConfig: NextConfig = {\n  async rewrites() {\n    return [\n      {\n        source: '/voice-api/:path*',\n        destination: \`\${VOICE_BACKEND_URL}/api/:path*\`,\n      },\n      {\n        source: '/pipeline-api/:path*',\n        destination: \`\${VOICE_BACKEND_URL}/api/:path*\`,\n      },\n    ];\n  },\n};\n\nexport default nextConfig;`}
                language="typescript"
              />

              <InfoBox type="arch" title="Stateful DB Sync">
                The frontend reads leads and stats directly from the Supabase client SDK. However, all outbound voice triggers and background scoring runs are processed asynchronously on the FastAPI backend, utilizing database status columns to track progress.
              </InfoBox>
            </div>
          </>
        );

      case 'scraping-role':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-500 font-mono select-none uppercase tracking-widest">
                Stage 1.1
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-none uppercase font-display bg-gradient-to-r from-white via-zinc-100 to-amber-500/90 bg-clip-text text-transparent">
                Google Maps Scraper
              </h1>
              <p className="text-zinc-400 text-base md:text-lg leading-relaxed font-sans max-w-3xl">
                The Scraping Agent initiates lead acquisition by launching targeted Google Maps crawls to find local businesses.
              </p>
            </div>

            <hr className="border-zinc-900 my-8" />

            <div className="space-y-6">
              <h3 id="scraper-module" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-amber-500">{"//"}</span> Scraper Agent Integration
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans font-sans">
                The scraper engine resides in the python module `pipeline_scraper.py`. It is triggered by the master orchestrator to scrape specific categories and locations:
              </p>
              <CodeBlock
                code={`# Trigger search target\nlocation = "Mumbai"\nbusiness_type = "interior designer"\n\n# Scraper targets Google Maps via Apify Actor id: nwua9Gu5YrADL7ZDj`}
                language="python"
              />

              <h3 id="scraper-flow" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Scraping & Callback Flow
              </h3>
              <ol className="space-y-3 text-sm text-zinc-400 list-decimal pl-5 font-sans">
                <li>
                  <strong className="text-zinc-200">Scrape Start</strong>: The frontend triggers the pipeline. The backend calls the Apify Actor REST API using the user&apos;s `APIFY_API_TOKEN`.
                </li>
                <li>
                  <strong className="text-zinc-200">Crawling Maps</strong>: The actor searches Google Maps for matching business listings, pulling details like address, phone, website, reviews count, claimed status, and social profiles.
                </li>
                <li>
                  <strong className="text-zinc-200">Webhook Response</strong>: When the Apify run completes, a webhook fires to the backend endpoint `/api/pipeline/webhook/apify`, carrying the `dataset_id`.
                </li>
                <li>
                  <strong className="text-zinc-200">Lead Insertion</strong>: The backend pulls the dataset entries, checks for duplicates, and inserts new leads into the user&apos;s database table with a default status of `new`.
                </li>
              </ol>

              <InfoBox type="info" title="Skip-Scrape Bypass Option">
                For development or testing, users can trigger the pipeline with `skipScrape: true` via `/api/pipeline/start`. This bypasses Apify scraping and runs the scoring and outreach steps directly on existing leads with status `new`.
              </InfoBox>
            </div>
          </>
        );

      case 'scoring-role':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-500 font-mono select-none uppercase tracking-widest">
                Stage 1.2
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-none uppercase font-display bg-gradient-to-r from-white via-zinc-100 to-amber-500/90 bg-clip-text text-transparent">
                AI Scoring Engine
              </h1>
              <p className="text-zinc-400 text-base md:text-lg leading-relaxed font-sans max-w-3xl">
                The Relevance Scoring Engine qualified leads programmatically using a local weighted algorithm to prioritize outreach budget.
              </p>
            </div>

            <hr className="border-zinc-900 my-8" />

            <div className="space-y-6">
              <h3 id="scoring-weights" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-amber-500">{"//"}</span> Scoring Criteria & Weights
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                Each lead is evaluated locally (no API costs) based on parameters returned by Google Maps:
              </p>

              <div className="overflow-x-auto border border-zinc-800 rounded bg-zinc-950/20 my-4 select-text">
                <table className="w-full text-left border-collapse text-xs md:text-sm font-sans">
                  <thead>
                    <tr className="border-b border-zinc-800 bg-zinc-900/50 text-zinc-300 font-bold uppercase tracking-wider">
                      <th className="p-3">Lead Parameter</th>
                      <th className="p-3">Points</th>
                      <th className="p-3">Relevance Justification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-900 text-zinc-400 font-mono">
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">website == null / empty</td>
                      <td className="p-3 text-amber-500 font-bold">+30</td>
                      <td className="p-3 font-sans">Primary target: local businesses that do not have a website.</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">has email OR phone</td>
                      <td className="p-3 text-amber-500 font-bold">+20</td>
                      <td className="p-3 font-sans">Required to ensure we have a valid outreach channel.</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">reviews_count &gt;= 50</td>
                      <td className="p-3 text-amber-500 font-bold">+15</td>
                      <td className="p-3 font-sans">Established business with customer flow (high budget).</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">reviews_count &gt;= 10</td>
                      <td className="p-3 text-amber-500 font-bold">+7</td>
                      <td className="p-3 font-sans">Moderately established local business.</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">rating &gt;= 4.0</td>
                      <td className="p-3 text-amber-500 font-bold">+10</td>
                      <td className="p-3 font-sans">Good local reputation, more likely to invest in growth.</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">has instagram_url OR facebook_url</td>
                      <td className="p-3 text-amber-500 font-bold">+10</td>
                      <td className="p-3 font-sans">Active social presence indicates willingness to market online.</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">is_claimed == false</td>
                      <td className="p-3 text-amber-500 font-bold">+10</td>
                      <td className="p-3 font-sans">Unclaimed listing suggests missing digital representation.</td>
                    </tr>
                    <tr className="hover:bg-zinc-900/10">
                      <td className="p-3 text-zinc-200">price_level == &quot;$$$&quot; or &quot;$$$$&quot;</td>
                      <td className="p-3 text-amber-500 font-bold">+5</td>
                      <td className="p-3 font-sans">Premium pricing implies higher margins and budget.</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <h3 id="qualification-threshold" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Qualification & Filtering
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans font-sans">
                The qualification step is processed inside the backend module `pipeline_scorer.py`. Leads with a calculated score below <strong>60</strong> are deleted to filter out low-value prospects. Remaining leads are qualified, and their database status is updated to `scored`.
              </p>

              <InfoBox type="arch" title="Customizing Thresholds">
                The score threshold is defined in the user settings table via `PREVIEW_SCORE_THRESHOLD`. Users can adjust this value down to 50 to capture a broader range of leads, or raise it to 75 to focus outreach only on high-value prospects.
              </InfoBox>
            </div>
          </>
        );

      case 'preview-role':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-500 font-mono select-none uppercase tracking-widest">
                Stage 1.3
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-none uppercase font-display bg-gradient-to-r from-white via-zinc-100 to-amber-500/90 bg-clip-text text-transparent">
                Vercel Preview Deployer
              </h1>
              <p className="text-zinc-400 text-base md:text-lg leading-relaxed font-sans max-w-3xl">
                The Preview Deployer automatically generates and programmatically publishes customized website previews to Vercel for qualified leads.
              </p>
            </div>

            <hr className="border-zinc-900 my-8" />

            <div className="space-y-6">
              <h3 id="template-lookup" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-amber-500">{"//"}</span> Template Resolution Sequence
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                The backend module `pipeline_preview.py` fetches templates from the `templates` database table. It resolves templates for scraped business categories in order:
              </p>
              <ul className="space-y-3 text-sm text-zinc-400 list-decimal pl-5 font-sans">
                <li>
                  <strong className="text-zinc-200">Exact Match</strong>: Searches for templates where `business_types` array contains the exact category scraped.
                </li>
                <li>
                  <strong className="text-zinc-200">Fuzzy Match</strong>: Looks for keyword overlaps in template titles.
                </li>
                <li>
                  <strong className="text-zinc-200">Fallback Match</strong>: Resolves to the template marked `is_default = true`.
                </li>
              </ul>

              <h3 id="interpolation-engine" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Variable Interpolation
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                The solved template content contains HTML with double-bracketed variables. The backend replaces these placeholders with lead-specific data:
              </p>
              <div className="p-4 border border-zinc-800 bg-zinc-950/40 rounded font-mono text-xs text-zinc-400">
                <span className="text-amber-500">{"{{"} BUSINESS_NAME {"}}"}</span> → lead.name<br />
                <span className="text-amber-500">{"{{"} RATING {"}}"}</span> → lead.rating<br />
                <span className="text-amber-500">{"{{"} REVIEWS_COUNT {"}}"}</span> → lead.reviews_count<br />
                <span className="text-amber-500">{"{{"} PHONE {"}}"}</span> → lead.phone
              </div>

              <h3 id="vercel-deployment" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Programmatic Vercel Deployments
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                Once the customized HTML is constructed, the deployer publishes it using the Vercel API and user credentials:
              </p>
              <ol className="space-y-3 text-sm text-zinc-400 list-decimal pl-5 font-sans">
                <li>Sends a POST request to Vercel Deployments endpoint.</li>
                <li>Uploads the custom index file as the project build payload.</li>
                <li>Saves the generated deployment URL as `preview_url` in the `leads` table.</li>
                <li>Updates lead status to `ready_to_send`.</li>
              </ol>

              <InfoBox type="arch" title="Vercel BYOK Token Requirement">
                This stage requires `VERCEL_TOKEN` and `VERCEL_PROJECT_ID` to be configured in the user settings. The Vercel project must be configured as a static workspace to handle programmatic HTML deploys.
              </InfoBox>
            </div>
          </>
        );

      case 'outbound-role':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-500 font-mono select-none uppercase tracking-widest">
                Stage 1.4
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-none uppercase font-display bg-gradient-to-r from-white via-zinc-100 to-amber-500/90 bg-clip-text text-transparent">
                Cold Outreach Channels
              </h1>
              <p className="text-zinc-400 text-base md:text-lg leading-relaxed font-sans max-w-3xl">
                The Outreach Agent drafts personalized copy and dispatches cold email and WhatsApp campaigns with built-in pacing.
              </p>
            </div>

            <hr className="border-zinc-900 my-8" />

            <div className="space-y-6">
              <h3 id="ai-message-generation" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-amber-500">{"//"}</span> Personalized AI Copywriter
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans font-sans">
                The module `pipeline_ai.py` calls the OpenRouter API (using `google/learnlm-2.0-flash-experimental` or user model select) to draft tailored message copy. It passes the business category, rating, and maps review highlights, instructing the model to pitch the custom website preview link:
              </p>
              <CodeBlock
                code={`# System instruction snippet\n"Draft a short, compelling message. Mention their Google rating of {rating} and pitch their custom preview link {preview_url} to solve their website gap."`}
                language="python"
              />

              <h3 id="multi-channel-dispatch" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Multi-Channel Outreach Dispatch
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans font-sans">
                The output module `pipeline_outbound.py` executes dispatch checks on qualified leads (`status = &apos;ready_to_send&apos;`):
              </p>
              <ul className="space-y-3 font-sans text-sm md:text-base text-zinc-400 list-none pl-0">
                <li className="flex items-start gap-2">
                  <Mail className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-zinc-200">Mailgun Cold Email</strong> — If the lead has a scraped email address, the system sends a customized email via Mailgun APIs (`MAILGUN_API_KEY`, `MAILGUN_DOMAIN`).
                  </div>
                </li>
                <li className="flex items-start gap-2">
                  <MessageSquare className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-zinc-200">WhatsApp Automation</strong> — If `WHATSAPP_MODE` is set to &apos;api&apos; and a valid phone number exists, the pipeline sends a WhatsApp message using Meta Cloud API.
                  </div>
                </li>
              </ul>

              <InfoBox type="warning" title="Anti-Spam Dispatch Pacing">
                Cold messaging tools enforce a 30-second pacing interval (`OUTBOUND_DELAY_MS` = 30000) between outbound dispatches. Running cold campaigns with zero delay risks IP blacklists and account suspensions.
              </InfoBox>
            </div>
          </>
        );

      case 'voice-role':
        return (
          <>
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-500 font-mono select-none uppercase tracking-widest">
                Stage 2.0
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-none uppercase font-display bg-gradient-to-r from-white via-zinc-100 to-amber-500/90 bg-clip-text text-transparent">
                AI Voice Calling
              </h1>
              <p className="text-zinc-400 text-base md:text-lg leading-relaxed font-sans max-w-3xl">
                The voice calling system coordinates WebRTC audio rooms and SIP trunks to conduct real-time cold call campaigns.
              </p>
            </div>

            <hr className="border-zinc-900 my-8" />

            <div className="space-y-6">
              <h3 id="campaign-schedule" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2">
                <span className="text-amber-500">{"//"}</span> Voice Campaign Orchestrator
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans font-sans">
                Voice campaigns are managed from the frontend Campaign Panel. Once triggered, the backend Campaign Auto-Runner reads the contacts queue, filters out leads that are already booked, and passes qualified leads to the dialer endpoint `/api/call`.
              </p>

              <h3 id="webrtc-sip-gemini" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> LiveKit & Gemini Live Voice Routing
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans font-sans">
                The call process is managed by `Backend/LIvekitAIVoice/agent.py`:
              </p>
              <ol className="space-y-3 text-sm text-zinc-400 list-decimal pl-5 font-sans">
                <li>
                  <strong className="text-zinc-200">Start LiveKit Room</strong>: The agent joins an isolated audio room hosted on LiveKit Cloud.
                </li>
                <li>
                  <strong className="text-zinc-200">SIP Call Dialing</strong>: Triggers the Vobiz SIP Gateway via trunk configurations to place an outbound PSTN call.
                </li>
                <li>
                  <strong className="text-zinc-200">Gemini Live Connection</strong>: Establishes a WebSocket stream to Gemini Live API (`gemini-3.1-flash-live-preview`), enabling conversation latency under 100ms.
                </li>
              </ol>

              <h3 id="agent-tools" className="text-lg md:text-xl font-bold text-white uppercase tracking-wider font-display flex items-center gap-2 mt-8">
                <span className="text-amber-500">{"//"}</span> Integrated Agent Tools
              </h3>
              <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-sans">
                The voice agent is equipped with Python tools defined in `tools.py` that run during active calls:
              </p>
              <ul className="space-y-3 font-sans text-xs md:text-sm text-zinc-400 list-none pl-0">
                <li className="p-3 border border-zinc-900 bg-zinc-950/40 rounded">
                  <strong className="text-white block uppercase tracking-wide text-xs mb-1 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    Cal.com Booking Sync
                  </strong>
                  If the business owner agrees to a consultation, the agent triggers cal.com integration to book a slot and sends an email confirmation.
                </li>
                <li className="p-3 border border-zinc-900 bg-zinc-950/40 rounded">
                  <strong className="text-white block uppercase tracking-wide text-xs mb-1">📝 CRM logging & Transcript Sync</strong>
                  Logs call outcomes (`booked`, `no_answer`, `not_interested`), saves call notes, and posts audio recording links back to the `call_logs` table.
                </li>
                <li className="p-3 border border-zinc-900 bg-zinc-950/40 rounded">
                  <strong className="text-white block uppercase tracking-wide text-xs mb-1">🧠 CRM Contact Memory</strong>
                  Saves context from previous calls to the `contact_memory` table, enabling the agent to remember lead details if a call gets disconnected and retried.
                </li>
              </ul>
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
          { id: 'core-philosophy', text: 'Core Philosophy' },
          { id: 'architectural-privacy', text: 'Stateless Privacy-First' },
        ];
      case 'requirements':
        return [
          { id: 'workstation-specs', text: 'Workstation Runtimes' },
          { id: 'database-instances', text: 'Required Databases' },
          { id: 'third-party-integrations', text: 'Third-Party Services' },
        ];
      case 'quickstart':
        return [
          { id: 'step-1-cloning', text: 'Step 1: Clone Repo' },
          { id: 'step-2-frontend', text: 'Step 2: Start Frontend' },
          { id: 'step-3-backend', text: 'Step 3: Start Backend' },
          { id: 'step-4-agent', text: 'Step 4: Launch Worker' },
        ];
      case 'usage-guide':
        return [
          { id: 'use-step-1', text: '1. Access Settings' },
          { id: 'use-step-2', text: '2. Define Targeting' },
          { id: 'use-step-3', text: '3. Monitor Progress' },
          { id: 'use-step-4', text: '4. Review Leads' },
          { id: 'use-step-5', text: '5. Run Outreach' },
          { id: 'use-step-6', text: '6. Check Bookings' },
        ];
      case 'env-vars':
        return [
          { id: 'frontend-env', text: 'Frontend Configuration' },
          { id: 'backend-env', text: 'Backend Configuration' },
        ];
      case 'byok-settings':
        return [
          { id: 'byok-pattern', text: 'BYOK SaaS Concept' },
          { id: 'settings-keys', text: 'Config Settings Reference' },
        ];
      case 'whatsapp-mode':
        return [
          { id: 'routing-modes', text: 'Integration Modes' },
          { id: 'meta-setup', text: 'Meta API Setup Guide' },
        ];
      case 'architecture-overview':
        return [
          { id: 'network-topology', text: 'System Topology' },
          { id: 'proxy-rewrites', text: 'Proxy Rewrite Rules' },
        ];
      case 'scraping-role':
        return [
          { id: 'scraper-module', text: 'Scraper Agent' },
          { id: 'scraper-flow', text: 'Scraping & Callback' },
        ];
      case 'scoring-role':
        return [
          { id: 'scoring-weights', text: 'Scoring Criteria' },
          { id: 'qualification-threshold', text: 'Qualification & Filter' },
        ];
      case 'preview-role':
        return [
          { id: 'template-lookup', text: 'Template Resolution' },
          { id: 'interpolation-engine', text: 'Variable Interpolation' },
          { id: 'vercel-deployment', text: 'Vercel Deployments' },
        ];
      case 'outbound-role':
        return [
          { id: 'ai-message-generation', text: 'AI Copywriter' },
          { id: 'multi-channel-dispatch', text: 'Outreach Dispatch' },
        ];
      case 'voice-role':
        return [
          { id: 'campaign-schedule', text: 'Campaign Orchestrator' },
          { id: 'webrtc-sip-gemini', text: 'Voice Routing' },
          { id: 'agent-tools', text: 'Integrated Agent Tools' },
        ];
      default:
        return [];
    }
  };

  const activeHeadings = getActiveSectionHeadings();

  return (
    <div className="w-full flex-1 flex flex-col font-sans relative">
      {/* ── HEADER ──────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 w-full border-b border-zinc-900 bg-background/80 backdrop-blur-md select-none">
        <div className="w-full max-w-7xl mx-auto h-14 px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
              className="md:hidden text-zinc-400 hover:text-white p-1 rounded focus:outline-none"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => handleSectionChange('intro')}>
              <div className="w-6 h-6 rounded bg-primary/10 border border-primary flex items-center justify-between p-1">
                <BookOpen className="w-3.5 h-3.5 text-primary" />
              </div>
              <span className="text-sm font-bold tracking-widest text-white font-display hidden sm:inline">
                CLIENTHUNTER PRO <span className="text-zinc-500">{"//"}</span> CORE DOCS
              </span>
            </div>
            <span className="px-1.5 py-0.5 text-[9px] font-bold font-mono tracking-widest bg-zinc-900 text-zinc-400 rounded border border-zinc-800">
              V4.1
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/')}
              className="text-xs font-bold font-display tracking-widest text-zinc-400 hover:text-primary active:scale-95 transition-all flex items-center gap-1.5 focus:outline-none"
            >
              DASHBOARD
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <ArrowRight className="w-4 h-4 text-zinc-600 hidden sm:inline" />
          </div>
        </div>
      </header>

      {/* ── THREE-COLUMN LAYOUT CONTAINER ──────────────────────── */}
      <div className="w-full max-w-7xl mx-auto flex-1 flex relative">
        
        {/* ── LEFT SIDEBAR (Collapsible / Mobile Drawer) ────────── */}
        <aside
          className={`
            fixed inset-y-0 left-0 z-40 w-64 border-r border-zinc-900 bg-background/95 backdrop-blur-md pt-14 transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:h-[calc(100vh-3.5rem)] select-none
            ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
            ${isSidebarCollapsed ? 'md:w-16' : 'md:w-64'}
          `}
        >
          {/* Mobile close button drawer */}
          <div className="md:hidden absolute top-4 right-4 z-50">
            <button
              onClick={() => setIsMobileSidebarOpen(false)}
              className="text-zinc-500 hover:text-white p-1 rounded focus:outline-none"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {/* Scrollable nav container */}
          <div className="w-full h-full overflow-y-auto px-4 py-6 scrollbar-none flex flex-col justify-between">
            <div className="space-y-6">
              {NAVIGATION.map((cat, catIdx) => (
                <div key={catIdx} className="space-y-1.5">
                  {!isSidebarCollapsed && (
                    <h5 className="text-[10px] font-bold font-display tracking-widest text-zinc-500 uppercase px-3 select-none">
                      {cat.title}
                    </h5>
                  )}
                  <ul className="space-y-1 list-none pl-0">
                    {cat.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeSection === item.id;
                      return (
                        <li key={item.id}>
                          <button
                            onClick={() => handleSectionChange(item.id)}
                            className={`
                              w-full flex items-center gap-3 px-3 py-2 rounded text-left transition-all group focus:outline-none
                              ${isActive
                                ? 'bg-primary/10 text-primary border-l-2 border-primary font-bold'
                                : 'text-zinc-400 hover:text-white hover:bg-zinc-900/40'
                              }
                            `}
                          >
                            <Icon className={`w-4 h-4 shrink-0 transition-transform ${isActive ? 'text-primary scale-110' : 'text-zinc-500 group-hover:text-zinc-300'}`} />
                            {!isSidebarCollapsed && (
                              <span className="text-xs uppercase font-bold tracking-wider font-display truncate">
                                {item.title}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>

            {/* Sidebar toggle button (desktop) */}
            <div className="hidden md:block pt-4 border-t border-zinc-900">
              <button
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                className="w-full flex items-center justify-center p-2 rounded text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900/40 transition-colors focus:outline-none"
              >
                {isSidebarCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4 text-primary" />
                ) : (
                  <div className="flex items-center gap-2 text-xs font-bold font-display tracking-wider">
                    <PanelLeftClose className="w-4 h-4" />
                    <span>COLLAPSE NAV</span>
                  </div>
                )}
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile sidebar backdrop overlay */}
        {isMobileSidebarOpen && (
          <div
            onClick={() => setIsMobileSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
          />
        )}

        {/* ── CENTER COLUMN (Documentation Content) ──────────────── */}
        <main className="flex-1 min-w-0 px-4 py-8 md:px-8 lg:px-12 relative overflow-y-auto">
          {/* Subtle Cyberpunk decoration line */}
          <div className="absolute top-0 left-0 w-px h-full bg-gradient-to-b from-zinc-900 via-transparent to-transparent pointer-events-none" />

          {/* Animate section switching using framer-motion */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="space-y-8 select-text"
            >
              {renderContent()}
            </motion.div>
          </AnimatePresence>

          {/* Bottom navigation helper */}
          <div className="border-t border-zinc-900 mt-16 pt-8 flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-bold font-display text-zinc-600 uppercase tracking-widest">
                ClientHunter Pro Docs
              </span>
              <span className="text-xs text-zinc-400 font-sans">
                Need extra assistance? Connect with team members on GitHub.
              </span>
            </div>
          </div>
        </main>

        {/* ── RIGHT SIDEBAR (On This Page Table of Contents) ───── */}
        <aside className="hidden lg:block w-52 shrink-0 border-l border-zinc-900 px-4 py-8 select-none">
          <div className="sticky top-24 space-y-4">
            <h5 className="text-[10px] font-bold font-display tracking-widest text-zinc-500 uppercase px-2">
              On This Page
            </h5>
            
            {activeHeadings.length > 0 ? (
              <ul className="space-y-2 list-none pl-0">
                {activeHeadings.map((heading) => (
                  <li key={heading.id}>
                    <button
                      onClick={() => {
                        const el = document.getElementById(heading.id);
                        if (el) {
                          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }}
                      className="w-full text-left text-xs text-zinc-400 hover:text-primary transition-colors hover:translate-x-0.5 transform duration-150 py-1 px-2 rounded hover:bg-zinc-900/10 focus:outline-none flex items-center gap-1.5"
                    >
                      <ChevronRight className="w-3 h-3 text-zinc-600 shrink-0" />
                      <span className="truncate font-sans font-medium">{heading.text}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-zinc-600 font-sans px-2 italic">
                No subheadings found in this section.
              </p>
            )}
          </div>
        </aside>

      </div>
    </div>
  );
}
