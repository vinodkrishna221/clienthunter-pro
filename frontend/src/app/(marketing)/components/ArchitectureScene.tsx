'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { 
  Target, Filter, MessageSquare, Phone, Calendar, 
  CheckCircle2, ChevronRight, Sparkles, TrendingUp,
  FileCode, Zap
} from 'lucide-react';
import { GridBackground } from './GridBackground';

gsap.registerPlugin(ScrollTrigger);

interface StageData {
  id: string;
  title: string;
  subtitle: string;
  status: 'active' | 'coming-soon';
  icon: React.FC<any>;
  description: string;
  leadName: string;
  leadScore: number;
  leadLoc: string;
  dotX: number; // percentage left in radar container
  dotY: number; // percentage top in radar container
}

const STAGES: StageData[] = [
  { 
    id: 'discover', 
    title: 'Discover', 
    subtitle: 'AI Lead Discovery',
    status: 'active',
    icon: Target, 
    description: 'Our AI scans Yelp, Google Maps, and local registries to identify matching target leads.',
    leadName: 'Apex Dental Care',
    leadScore: 96,
    leadLoc: 'New York, NY',
    dotX: 30,
    dotY: 25
  },
  { 
    id: 'qualify', 
    title: 'Qualify', 
    subtitle: 'Lead Scoring & Filtering',
    status: 'active',
    icon: Filter, 
    description: 'Automatically qualifications check and priority scoring based on intent metrics.',
    leadName: 'Nova Dental Group',
    leadScore: 92,
    leadLoc: 'Chicago, IL',
    dotX: 70,
    dotY: 20
  },
  { 
    id: 'create-demo', 
    title: 'Create Demo', 
    subtitle: 'Website Creation',
    status: 'active',
    icon: FileCode, 
    description: 'Generates a personalized website mockup using lead details and local template patterns.',
    leadName: 'Nova Dental Group',
    leadScore: 92,
    leadLoc: 'Chicago, IL',
    dotX: 85,
    dotY: 42
  },
  { 
    id: 'deploy-preview', 
    title: 'Deploy Preview', 
    subtitle: 'Vercel Deployment',
    status: 'active',
    icon: Zap, 
    description: 'Deploy the static template preview to Vercel programmatic API for a unique slug URL.',
    leadName: 'Nova Dental Group',
    leadScore: 92,
    leadLoc: 'Chicago, IL',
    dotX: 60,
    dotY: 55
  },
  { 
    id: 'contact', 
    title: 'Contact', 
    subtitle: 'Autopilot Outreach',
    status: 'active',
    icon: MessageSquare, 
    description: 'Engage target contacts automatically across email and WhatsApp channels.',
    leadName: 'Skyline Realtors',
    leadScore: 98,
    leadLoc: 'Austin, TX',
    dotX: 80,
    dotY: 75
  },
  { 
    id: 'nurture', 
    title: 'Nurture', 
    subtitle: 'AI Voice Calling',
    status: 'coming-soon',
    icon: Phone, 
    description: 'Autonomous voice agent calls to answer questions and qualify appointment details.',
    leadName: 'Zen Oasis Spa',
    leadScore: 94,
    leadLoc: 'Miami, FL',
    dotX: 40,
    dotY: 80
  },
  { 
    id: 'close', 
    title: 'Close', 
    subtitle: 'Auto-Booking Meetings',
    status: 'coming-soon',
    icon: Calendar, 
    description: 'Directly schedule open calendar times with qualified and interested leads.',
    leadName: 'Elite Orthodontics',
    leadScore: 97,
    leadLoc: 'Los Angeles, CA',
    dotX: 50,
    dotY: 48
  }
];

// ==========================================
// DETAILED STAGE DASHBOARDS
// ==========================================

function DiscoverDashboard() {
  return (
    <div className="flex flex-col h-full justify-between p-6 bg-[#161710]/40 border border-white/5 rounded-2xl backdrop-blur-xl animate-fade-in text-sans">
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-widest flex items-center gap-1.5">
            <Sparkles size={12} /> pipeline_scraper.py
          </span>
          <span className="text-[10px] text-white/40 font-mono">Apify Actor Active</span>
        </div>
        <h4 className="text-xl font-bold text-white mb-1">AI Lead Discovery</h4>
        <p className="text-xs text-white/50 leading-relaxed mb-4">Scraping local businesses from Google Maps via actor <span className="font-mono text-amber-200">nwua9Gu5YrADL7ZDj</span>.</p>

        <div className="space-y-2">
          <div className="flex justify-between items-center p-2.5 rounded bg-white/[0.02] border border-white/5">
            <span className="text-xs text-white/70">Apex Dental Care</span>
            <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
              Scraped <TrendingUp size={10} />
            </span>
          </div>
          <div className="flex justify-between items-center p-2.5 rounded bg-white/[0.02] border border-white/5">
            <span className="text-xs text-white/70">Nova Dental Group</span>
            <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
              Scraped <TrendingUp size={10} />
            </span>
          </div>
          <div className="flex justify-between items-center p-2.5 rounded bg-white/[0.02] border border-white/5">
            <span className="text-xs text-white/70">Skyline Realtors</span>
            <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
              Scraped <TrendingUp size={10} />
            </span>
          </div>
        </div>
      </div>

      <div className="text-[10px] text-white/40 bg-white/[0.01] border border-white/5 py-2 px-3 rounded text-center">
        ⚡ Google Maps Scraper: fetched 48 leads in this batch
      </div>
    </div>
  );
}

function QualifyDashboard() {
  const [qualScore, setQualScore] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setQualScore(prev => (prev >= 92 ? 0 : prev + 4));
    }, 80);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col h-full justify-between p-6 bg-[#161710]/40 border border-white/5 rounded-2xl backdrop-blur-xl animate-fade-in text-sans">
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-widest flex items-center gap-1.5">
            <Filter size={12} /> pipeline_scorer.py
          </span>
          <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded font-mono font-semibold">Priority Match</span>
        </div>
        <h4 className="text-xl font-bold text-white mb-1">Lead Scoring Filters</h4>
        <p className="text-xs text-white/50 leading-relaxed mb-4">Evaluating signals in user database to filter qualified leads (Threshold: 60).</p>

        <div className="flex gap-4 items-center mb-4">
          <div className="w-16 h-16 rounded-full border border-amber-500/20 bg-amber-500/5 flex flex-col justify-center items-center relative">
            <span className="text-lg font-mono font-bold text-amber-400">{qualScore}</span>
            <span className="text-[8px] text-white/40 uppercase font-semibold">Score</span>
          </div>
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-white/80">
              <CheckCircle2 size={12} className="text-emerald-400" />
              <span>No Website (+30pts)</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-white/80">
              <CheckCircle2 size={12} className="text-emerald-400" />
              <span>Has Phone & Email (+20pts)</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-white/40">
              <CheckCircle2 size={12} className="text-white/20" />
              <span>Google Maps rating &gt;= 4.0 (+10pts)</span>
            </div>
          </div>
        </div>
      </div>

      <div className="text-[10px] text-amber-300/80 bg-amber-500/10 border border-amber-500/20 py-2 px-3 rounded text-center font-semibold animate-pulse">
        🔥 Scored lead saved to leads table (status: scored)
      </div>
    </div>
  );
}

function CreateDemoDashboard() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => (prev >= 100 ? 0 : prev + 4));
    }, 120);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col h-full justify-between p-6 bg-[#161710]/40 border border-white/5 rounded-2xl backdrop-blur-xl animate-fade-in text-sans">
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-widest flex items-center gap-1.5">
            <FileCode size={12} /> pipeline_preview.py
          </span>
          <span className="text-[10px] text-white/40 font-mono">Supabase Templates</span>
        </div>
        <h4 className="text-xl font-bold text-white mb-1">AI Website Generator</h4>
        <p className="text-xs text-white/50 leading-relaxed mb-4">Injecting lead data into business template placeholders.</p>

        <div className="bg-black/30 border border-white/5 rounded-xl p-3 text-[10px] font-mono text-white/70 space-y-1 min-h-[110px] flex flex-col justify-between">
          <div className="space-y-1">
            <div className="text-amber-400/90 font-bold flex justify-between text-[9px] border-b border-white/5 pb-1 mb-1.5">
              <span>⚙️ COMPILING: dental_default.html</span>
              <span>{progress}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/40">Replacing {'{{company_name}}'} ➔</span>
              <span className="text-emerald-400 font-semibold truncate max-w-[120px]">Nova Dental Group</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/40">Replacing {'{{phone}}'} ➔</span>
              <span className="text-emerald-400 font-semibold">+1 (312) 555-0192</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/40">Injecting {'{{services}}'} ➔</span>
              <span className="text-white/70 truncate max-w-[120px]">Implants, Ortho, Cleanings</span>
            </div>
          </div>

          <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden mt-1.5">
            <div className="bg-amber-400 h-full transition-all duration-100" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      <div className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 py-2 px-3 rounded text-center font-semibold">
        ✓ Static asset compilation completed
      </div>
    </div>
  );
}

function DeployPreviewDashboard() {
  const [deployStep, setDeployStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setDeployStep(prev => (prev >= 3 ? 0 : prev + 1));
    }, 1600);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col h-full justify-between p-6 bg-[#161710]/40 border border-white/5 rounded-2xl backdrop-blur-xl animate-fade-in text-sans">
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-widest flex items-center gap-1.5">
            <Zap size={12} className="animate-pulse" /> Vercel hosting API
          </span>
          <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded font-mono font-semibold">API Online</span>
        </div>
        <h4 className="text-xl font-bold text-white mb-1">Vercel Deployment</h4>
        <p className="text-xs text-white/50 leading-relaxed mb-4">Uploading instance and provisioning secure preview slug.</p>

        <div className="bg-black/30 border border-white/5 rounded-xl p-3 text-[10px] font-mono text-white/70 space-y-1 min-h-[106px] flex flex-col justify-between">
          <div className="space-y-0.5">
            <div className={`transition-all duration-300 ${deployStep >= 0 ? 'text-white/90' : 'text-white/20'}`}>
              🚀 [1/3] Creating deployment build...
            </div>
            <div className={`transition-all duration-300 ${deployStep >= 1 ? 'text-white/90' : 'text-white/20'}`}>
              📦 [2/3] Registering unique route...
            </div>
            <div className={`transition-all duration-300 ${deployStep >= 2 ? 'text-white/90' : 'text-white/20'}`}>
              ✅ [3/3] Deployment status: <span className="text-emerald-400 font-semibold animate-pulse">READY</span>
            </div>
          </div>

          {deployStep >= 2 && (
            <div className="border border-emerald-500/20 bg-emerald-500/5 rounded-md p-1.5 text-center mt-1.5 flex items-center justify-between gap-2 animate-fade-in">
              <span className="text-[9px] text-emerald-400 font-semibold truncate">nova-dental-group.clienthunter.app</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            </div>
          )}
        </div>
      </div>

      <div className="text-[10px] text-white/40 bg-white/[0.01] border border-white/5 py-2 px-3 rounded text-center">
        ⚡ Domain mapped on Vercel Edge Network
      </div>
    </div>
  );
}

function ContactDashboard() {
  const [typedText, setTypedText] = useState('');
  const [cooldown, setCooldown] = useState(30);
  const message = 'Hello! We created a custom web design preview tailored for Skyline Realtors. Tap here to inspect...';

  useEffect(() => {
    let index = 0;
    const interval = setInterval(() => {
      if (index < message.length) {
        setTypedText(prev => prev + message.charAt(index));
        index++;
      } else {
        setTypedText('');
        index = 0;
      }
    }, 45);
    return () => clearInterval(interval);
  }, [message]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCooldown(c => (c <= 1 ? 30 : c - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col h-full justify-between p-6 bg-[#161710]/40 border border-white/5 rounded-2xl backdrop-blur-xl animate-fade-in text-sans">
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-widest flex items-center gap-1.5">
            <MessageSquare size={12} /> pipeline_outbound.py
          </span>
          <span className="text-[10px] text-white/40 font-mono">Meta WhatsApp API</span>
        </div>
        <h4 className="text-xl font-bold text-white mb-1">Autopilot Outreach</h4>
        <p className="text-xs text-white/50 leading-relaxed mb-3">Sending personalized message templates via WhatsApp and Mailgun.</p>

        <div className="bg-black/30 border border-white/5 rounded-xl p-3 text-[11px] font-sans text-white/80 min-h-[110px] flex flex-col justify-between">
          <div className="border-b border-white/5 pb-1 mb-1.5 text-emerald-400 flex justify-between font-bold">
            <span>💬 OUTBOUND DISPATCHER</span>
            <span className="text-[9px] text-amber-400 font-normal">Delay: {cooldown}s</span>
          </div>
          <p className="italic leading-relaxed flex-1 text-[10px]">{typedText}<span className="animate-ping">|</span></p>
        </div>
      </div>

      <div className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 py-2 px-3 rounded text-center font-semibold">
        ✓ Rate-limiting throttle active: 30s delay between sends
      </div>
    </div>
  );
}

function NurtureDashboard() {
  const [pulse, setPulse] = useState(false);
  const [activeSpeech, setActiveSpeech] = useState(0);
  const dialogs = useMemo(() => [
    'AI: Hi Dr. Smith, I noticed you have some slots open tomorrow...',
    'Lead: Oh, hi! Yes, I was looking at that custom website draft.',
    'AI: Excellent! Would you like me to book a slot for a qualifying demo?'
  ], []);

  useEffect(() => {
    const pulseInterval = setInterval(() => setPulse(p => !p), 400);
    const textInterval = setInterval(() => {
      setActiveSpeech(prev => (prev + 1) % dialogs.length);
    }, 2800);
    return () => {
      clearInterval(pulseInterval);
      clearInterval(textInterval);
    };
  }, [dialogs.length]);

  return (
    <div className="relative flex flex-col h-full justify-between p-6 bg-[#161710]/40 border border-white/5 rounded-2xl backdrop-blur-xl animate-fade-in text-sans overflow-hidden">
      <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#161710]/40 backdrop-blur-[3px]">
        <div className="px-4 py-1.5 bg-[#181912]/90 border border-white/10 rounded-full">
          <span className="text-[10px] text-white/80 tracking-widest uppercase font-semibold">Coming Soon</span>
        </div>
      </div>
      <div className="flex flex-col h-full justify-between opacity-50 pointer-events-none">
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-widest flex items-center gap-1.5">
              <Phone size={12} className="animate-bounce" /> agent.py
            </span>
            <span className="text-[10px] text-rose-500 font-bold animate-pulse flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> LIVE CALL (SIP)
            </span>
          </div>
          <h4 className="text-xl font-bold text-white mb-1">AI Voice Agent</h4>
          <p className="text-xs text-white/50 leading-relaxed mb-3">Conducting real-time calls using Gemini Live API &amp; Vobiz SIP Trunking.</p>

          {/* Pulsing visual wave */}
          <div className="h-8 flex items-center justify-center gap-1 bg-black/35 rounded border border-white/5 mb-3 px-4">
            {[...Array(12)].map((_, i) => {
              const h = 8 + (Math.sin(i * 0.6) * 12);
              return (
                <div 
                  key={i}
                  className="w-1 rounded-full bg-[var(--dm-accent-amber)] transition-all duration-300"
                  style={{ height: `${pulse ? h * 0.5 : h}px` }}
                />
              );
            })}
          </div>

          <div className="p-2.5 bg-black/30 border border-white/5 rounded min-h-[60px] flex items-center justify-center">
            <p className="text-[10px] text-white/90 italic text-center leading-relaxed">
              {dialogs[activeSpeech]}
            </p>
          </div>
        </div>

        <div className="text-[10px] text-white/40 bg-white/[0.01] border border-white/5 py-2 px-3 rounded text-center">
          ⚡ LiveKit Agent worker: WebRTC stream connected
        </div>
      </div>
    </div>
  );
}

function CloseDashboard() {
  const [booked, setBooked] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => setBooked(b => !b), 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative flex flex-col h-full justify-between p-6 bg-[#161710]/40 border border-white/5 rounded-2xl backdrop-blur-xl animate-fade-in text-sans overflow-hidden">
      <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#161710]/40 backdrop-blur-[3px]">
        <div className="px-4 py-1.5 bg-[#181912]/90 border border-white/10 rounded-full">
          <span className="text-[10px] text-white/80 tracking-widest uppercase font-semibold">Coming Soon</span>
        </div>
      </div>
      <div className="flex flex-col h-full justify-between opacity-50 pointer-events-none">
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] text-amber-400 font-semibold uppercase tracking-widest flex items-center gap-1.5">
              <Calendar size={12} /> appointments table
            </span>
            <span className="text-[10px] text-white/40 font-mono">Cal.com Sync</span>
          </div>
          <h4 className="text-xl font-bold text-white mb-1">Meeting Confirmed</h4>
          <p className="text-xs text-white/50 leading-relaxed mb-3">Routing qualified meetings and logging slots in Supabase.</p>

          <div className="p-3 bg-black/30 border border-white/5 rounded-xl min-h-[106px] flex flex-col justify-between">
            <div className="text-[10px] text-white/40 border-b border-white/5 pb-1 mb-1 flex justify-between font-bold">
              <span>📅 APPOINTMENTS COMPLETED</span>
              <span className="text-[9px] text-[var(--dm-accent-amber)] font-normal">Ready</span>
            </div>

            {booked ? (
              <div className="flex-1 flex flex-col items-center justify-center py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg animate-bounce">
                <CheckCircle2 size={16} className="text-emerald-400 mb-0.5" />
                <span className="text-[9px] font-bold text-white leading-none">Booking Confirmed!</span>
                <span className="text-[8px] text-white/50">Monday, June 15 @ 2:00 PM</span>
              </div>
            ) : (
              <div className="flex-1 flex gap-1.5 justify-between items-center pt-1.5">
                <div className="flex-1 py-1.5 text-center border border-white/5 rounded bg-white/[0.02] text-[9px] text-white/40">10:00 AM</div>
                <div className="flex-1 py-1.5 text-center border border-amber-500/30 rounded bg-amber-500/10 text-[9px] text-[var(--dm-accent-amber)] animate-pulse">2:00 PM</div>
                <div className="flex-1 py-1.5 text-center border border-white/5 rounded bg-white/[0.02] text-[9px] text-white/40">4:30 PM</div>
              </div>
            )}
          </div>
        </div>

        <div className="text-[10px] text-white/40 bg-white/[0.01] border border-white/5 py-2 px-3 rounded text-center">
          ✓ Syncing appointments calendar database table
        </div>
      </div>
    </div>
  );
}

// ==========================================
// MAIN ARCHITECTURESCENE COMPONENT
// ==========================================

export default function ArchitectureScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const headingGroupRef = useRef<HTMLDivElement>(null);
  const subtitleRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const radarContainerRef = useRef<HTMLDivElement>(null);
  const connectionLineRef = useRef<SVGPathElement>(null);
  
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Resize listener
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || isMobile) return;

    // Accessibility motion check
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      return;
    }

    const ctx = gsap.context(() => {
      // Pin timeline across 7 screens of height
      gsap.timeline({
        scrollTrigger: {
          id: 'arch-st-dashboard',
          trigger: section,
          pin: true,
          start: 'top top',
          end: '+=600%',
          scrub: 0.5,
          anticipatePin: 1,
          onUpdate: (self) => {
            // Map progress to stage index 0..6
            const prog = self.progress;
            const index = Math.min(6, Math.floor(prog * 7.01));
            setActiveStageIdx(index);
          }
        }
      });

      // Animate line path glow
      if (connectionLineRef.current) {
        gsap.to(connectionLineRef.current, {
          strokeDashoffset: 0,
          repeat: -1,
          duration: 3,
          ease: 'none'
        });
      }

    }, section);

    return () => ctx.revert();
  }, [isMobile]);

  const handleStageClick = (idx: number) => {
    const stage = STAGES[idx];
    if (stage && stage.status === 'coming-soon') {
      setToastMessage('🚀 Coming Soon — Join the waitlist');
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }
    setActiveStageIdx(idx);
  };

  // Render active dashboard view
  const renderDashboard = (index: number) => {
    switch (index) {
      case 0: return <DiscoverDashboard />;
      case 1: return <QualifyDashboard />;
      case 2: return <CreateDemoDashboard />;
      case 3: return <DeployPreviewDashboard />;
      case 4: return <ContactDashboard />;
      case 5: return <NurtureDashboard />;
      case 6: return <CloseDashboard />;
      default: return null;
    }
  };

  const activeStage = STAGES[activeStageIdx] || STAGES[0];

  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        .dm-arch-section {
          background-color: #000000;
          position: relative;
          contain: layout style;
          height: 100vh;
          display: flex;
          flex-direction: column;
          justify-content: space-evenly;
          align-items: center;
          padding: 6vh 24px;
          overflow: hidden;
        }
        @media (max-width: 1023px) {
          .dm-arch-section {
            height: auto;
            min-height: 100vh;
            display: block;
            padding: 80px 20px 40px 20px;
            overflow: visible;
          }
        }
        .dm-arch-bg-grain {
          position: absolute;
          inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
          opacity: 0.03;
          pointer-events: none;
          z-index: 1;
        }
        .dm-arch-bg-glow {
          position: absolute;
          inset: 0;
          background: radial-gradient(ellipse at 50% 50%, rgba(255,229,102,0.05), transparent 60%);
          pointer-events: none;
          z-index: 1;
        }
        .dm-arch-scene-indicator {
          position: absolute;
          top: 24px;
          left: 24px;
          opacity: 0.4;
          font-family: var(--dm-font-display);
          color: var(--dm-text-muted);
          font-size: var(--dm-text-xs);
          letter-spacing: 0.1em;
          z-index: 10;
        }
        .dm-arch-heading-group {
          position: relative;
          text-align: center;
          z-index: 20;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .dm-arch-subtitle {
          font-family: var(--dm-font-display);
          font-size: var(--dm-text-xs);
          color: var(--dm-accent-sage);
          letter-spacing: 0.25em;
          text-transform: uppercase;
          margin-bottom: 8px;
        }
        .dm-arch-headline {
          font-family: var(--dm-font-display);
          font-size: clamp(1.8rem, 4vw, 2.8rem);
          font-weight: 800;
          line-height: 1.15;
          color: var(--dm-text-primary);
        }
        .dm-arch-subtext {
          font-family: var(--dm-font-body);
          font-size: var(--dm-text-base);
          color: var(--dm-text-body);
          margin-top: 10px;
          max-width: 500px;
        }

        /* RADAR SCENE ELEMENTS (LEFT 45%) */
        .dm-radar-box {
          width: 360px;
          height: 360px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.04);
          background: radial-gradient(circle, rgba(24, 25, 18, 0.3) 0%, transparent 80%);
          position: relative;
          overflow: visible;
        }
        .dm-radar-sweep-beam {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background: conic-gradient(from 0deg at 50% 50%, rgba(255, 229, 102, 0.12) 0deg, transparent 90deg, transparent 360deg);
          animation: dm-sweep 5s linear infinite;
        }
        @keyframes dm-sweep {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        .dm-radar-ring {
          position: absolute;
          border-radius: 50%;
          border: 1px dashed rgba(255,255,255,0.03);
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
        }

        .dm-radar-dot {
          position: absolute;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background-color: rgba(255,255,255,0.15);
          transform: translate(-50%, -50%);
          cursor: pointer;
          transition: all 0.3s;
        }
        .dm-radar-dot-active {
          background-color: var(--dm-accent-amber);
          box-shadow: 0 0 14px var(--dm-accent-amber);
          scale: 1.4;
        }

        /* CONNECTED HUD CALLOUT CARD */
        .dm-hud-callout {
          position: absolute;
          background: rgba(18, 19, 12, 0.95);
          border: 1px solid var(--dm-border);
          border-radius: 12px;
          padding: 12px;
          min-width: 170px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.5);
          pointer-events: none;
          z-index: 50;
          transform: translate(-50%, -125%);
          backdrop-filter: blur(12px);
          transition: all 0.4s cubic-bezier(0.25, 1, 0.5, 1);
        }
        .dm-hud-title {
          font-[9px];
          font-weight: 700;
          color: var(--dm-accent-amber);
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }
        .dm-hud-name {
          font-size: 12px;
          font-weight: bold;
          color: white;
          margin-top: 2px;
        }
        .dm-hud-details {
          font-size: 10px;
          color: var(--dm-text-muted);
          margin-top: 2px;
        }

        /* WORKFLOW CARD (RIGHT 55%) */
        .dm-workflow-panel-container {
          width: 100%;
          border-radius: 1.5rem;
          background: rgba(24, 25, 18, 0.3);
          border: 1px solid rgba(255, 255, 255, 0.04);
          box-shadow: 0 20px 40px rgba(0,0,0,0.25);
          overflow: hidden;
          transition: border-color 0.3s;
          will-change: transform, opacity;
        }
        .dm-workflow-panel-container:hover {
          border-color: rgba(255, 255, 255, 0.08);
        }

        /* Animation utilities */
        .animate-fade-in {
          animation: dm-fade-in 0.5s cubic-bezier(0.25, 1, 0.5, 1) forwards;
        }
        @keyframes dm-fade-in {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* Dynamic SVG line connecting Radar to Card */
        .dm-connector-svg {
          position: absolute;
          width: 100%;
          height: 100%;
          inset: 0;
          pointer-events: none;
          z-index: 5;
          will-change: transform, opacity;
        }
      `}} />

      <section ref={sectionRef} className="dm-arch-section w-full flex flex-col justify-between">
        <div className="dm-arch-bg-grain" />
        <div className="dm-arch-bg-glow" />
        <GridBackground opacity={0.03} className="z-[1]" />
        
        <div className="dm-arch-scene-indicator">03 / 06</div>

        {/* Layer 2: Headline Zone */}
        <div className="dm-arch-heading-group px-6 w-full" ref={headingGroupRef}>
          <div className="dm-arch-subtitle" ref={subtitleRef}>The Pipeline</div>
          <h2 className="dm-arch-headline" ref={headlineRef}>
            Built to <span style={{ color: 'var(--dm-accent-amber)' }}>find.</span> Made to <span style={{ color: 'var(--dm-accent-amber)' }}>close.</span>
          </h2>
        </div>

        {/* Desktop Split Dashboard View */}
        {!isMobile ? (
          <div className="flex flex-row items-center justify-between gap-12 w-full max-w-6xl mx-auto px-6 z-10 relative">
            
            {/* SVG Connection Lines between Active Dot and Card */}
            <svg className="dm-connector-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="connector-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="var(--dm-accent-amber)" />
                  <stop offset="100%" stopColor="var(--dm-accent-coral)" />
                </linearGradient>
              </defs>
              <path
                ref={connectionLineRef}
                d="M 25 50 Q 40 35, 55 50"
                stroke="url(#connector-gradient)"
                strokeWidth="0.5"
                strokeOpacity="0.4"
                strokeDasharray="2 2"
                strokeDashoffset="100"
                fill="none"
              />
            </svg>

            {/* Left Column (45%): Radar Scene */}
            <div className="w-[45%] flex justify-center items-center relative min-h-[380px]" ref={radarContainerRef}>
              <div className="dm-radar-box">
                {/* Sweep Beam */}
                <div className="dm-radar-sweep-beam" />
                
                {/* Dotted Grid Marks */}
                <div className="dm-radar-ring w-[120px] h-[120px]" />
                <div className="dm-radar-ring w-[240px] h-[240px]" />
                <div className="dm-radar-ring w-[340px] h-[340px]" />
                
                {/* HUD Connected Box */}
                {activeStage && (
                  <div 
                    className="dm-hud-callout"
                    style={{ 
                      left: `${activeStage.dotX}%`, 
                      top: `${activeStage.dotY}%` 
                    }}
                  >
                    <div className="dm-hud-title">LEAD DETECTED</div>
                    <div className="dm-hud-name">{activeStage.leadName}</div>
                    <div className="dm-hud-details">{activeStage.leadLoc} · {activeStage.leadScore}% Match</div>
                  </div>
                )}

                {/* Radar target dots */}
                {STAGES.map((stage, idx) => {
                  const isActive = idx === activeStageIdx;
                  return (
                    <div 
                      key={stage.id}
                      onClick={() => handleStageClick(idx)}
                      className={`dm-radar-dot ${isActive ? 'dm-radar-dot-active' : ''}`}
                      style={{ 
                        left: `${stage.dotX}%`, 
                        top: `${stage.dotY}%` 
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Right Column (55%): Workflow Card Dashboard */}
            <div className="w-[55%] min-h-[390px] flex flex-col justify-center">
              <div className="dm-workflow-panel-container h-[380px]">
                {renderDashboard(activeStageIdx)}
              </div>
            </div>

          </div>
        ) : (
          /* Mobile Timeline Stack Fallback */
          <div className="flex flex-col gap-6 px-6 pb-20 w-full pt-8 relative z-10 animate-fade-in">
            {STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              
              return (
                <div 
                  key={stage.id} 
                  className="flex gap-4 items-start cursor-pointer w-full group"
                  onClick={() => handleStageClick(idx)}
                >
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full border flex items-center justify-center bg-[#181912] z-10 transition-all duration-300 ${
                      idx === activeStageIdx ? 'border-amber-400 bg-amber-400/10' : 'border-white/10'
                    }`}>
                      <Icon size={18} color="var(--dm-accent-amber)" />
                    </div>
                    {idx < STAGES.length - 1 && (
                      <div className={`w-[1px] h-20 bg-gradient-to-b opacity-20 ${
                        idx < activeStageIdx ? 'from-amber-400 to-white/10' : 'from-white/10 to-white/5'
                      }`} />
                    )}
                  </div>
                  
                  <div className={`flex-1 p-5 rounded-2xl border bg-[#181912]/50 backdrop-blur-md transition-all duration-300 ${
                    idx === activeStageIdx 
                      ? 'border-amber-500/30 bg-[#181912]/80' 
                      : 'border-white/5 opacity-60'
                  }`}>
                    {stage.status === 'coming-soon' && <span className="text-[10px] text-[var(--dm-accent-sage)] tracking-wider uppercase font-semibold block mb-1">🔒 Coming Soon</span>}
                    <h4 className="font-display font-semibold text-white text-base mb-1.5 flex items-center gap-1.5">
                      {stage.subtitle}
                      <ChevronRight size={14} className="text-white/30 group-hover:translate-x-1 transition-transform" />
                    </h4>
                    <p className="text-xs text-[var(--dm-text-body)] leading-relaxed mb-3">{stage.description}</p>
                    
                    {/* Inline Preview inside active Mobile Step */}
                    {idx === activeStageIdx && (
                      <div className="w-full h-[150px] bg-black/60 rounded-xl overflow-hidden border border-white/5 shadow-inner mt-2">
                        {renderDashboard(idx)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Desktop Bottom Progress Timeline Navigation */}
        {!isMobile && (
          <div className="flex justify-center items-center gap-3 max-w-5xl mx-auto border-t border-white/5 pt-6 w-full z-10">
            {STAGES.map((stage, idx) => (
              <React.Fragment key={stage.id}>
                <div 
                  onClick={() => handleStageClick(idx)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full border cursor-pointer transition-all duration-300 ${
                    idx === activeStageIdx 
                      ? 'bg-[var(--dm-accent-amber)]/10 border-[var(--dm-accent-amber)]/30 text-white font-semibold' 
                      : idx < activeStageIdx 
                        ? 'border-white/10 text-[var(--dm-accent-sage)]' 
                        : 'border-white/[0.02] text-white/30'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${idx === activeStageIdx ? 'bg-[var(--dm-accent-amber)] animate-pulse' : idx < activeStageIdx ? 'bg-[var(--dm-accent-sage)]' : 'bg-white/20'}`} />
                  <span className="text-[10px] tracking-wider uppercase font-display">{stage.title}</span>
                </div>
                {idx < STAGES.length - 1 && (
                  <div className={`h-[1px] w-4 transition-all duration-300 ${idx < activeStageIdx ? 'bg-[var(--dm-accent-sage)]/50' : 'bg-white/5'}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* Dual bottom-corner radial lights */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 w-1/2 h-[60%] z-[3]"
          style={{ background: 'var(--dm-light-left)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 w-1/2 h-[60%] z-[3]"
          style={{ background: 'var(--dm-light-right)' }}
        />
      </section>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="dm-arch-toast">
          {toastMessage}
        </div>
      )}
    </>
  );
}
