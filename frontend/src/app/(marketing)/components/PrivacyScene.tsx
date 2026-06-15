'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { 
  Lock, Shield, Key, BarChart3, Activity, Database, 
  TrendingDown, ServerOff, FileJson, Check,
  ShieldCheck, DollarSign, Plus, X
} from 'lucide-react';
import { GridBackground } from './GridBackground';

gsap.registerPlugin(ScrollTrigger);

// Tab Types
type TabType = 'keys' | 'usage' | 'activity' | 'security';

// API Key Interface
interface APIKeyItem {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'inactive';
}

const INITIAL_KEYS: APIKeyItem[] = [
  { id: 'apify', name: 'Apify', description: 'Google Maps scraping (actor nwua9Gu5YrADL7ZDj)', status: 'active' },
  { id: 'openrouter', name: 'OpenRouter', description: 'AI messaging (GPT-3.5 / Gemini)', status: 'active' },
  { id: 'vercel', name: 'Vercel', description: 'Programmatic website preview hosting', status: 'active' },
  { id: 'meta-mailgun', name: 'Meta / Mailgun', description: 'WhatsApp & Email outbound dispatch', status: 'active' },
];

export function PrivacyScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const headingGroupRef = useRef<HTMLDivElement>(null);
  const calloutRef = useRef<HTMLDivElement>(null);
  const mockupWrapperRef = useRef<HTMLDivElement>(null);
  const mockupRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const bottomRowRef = useRef<HTMLDivElement>(null);
  
  const [activeTab, setActiveTab] = useState<TabType>('keys');
  const [apiKeys, setApiKeys] = useState<APIKeyItem[]>(INITIAL_KEYS);
  
  // Add Key Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalProvider, setModalProvider] = useState('Gemini');
  const [modalKeyInput, setModalKeyInput] = useState('');
  const [isTypingSimulated, setIsTypingSimulated] = useState(false);
  const [isEncrypting, setIsEncrypting] = useState(false);
  
  // Activity Logs state
  const [logs, setLogs] = useState<string[]>([
    '[12:04:12] [Apify] Scraped 48 local listings from Google Maps',
    '[12:04:14] [Scorer] Evaluated 48 leads. 18 qualified (Score >= 60). 30 deleted.',
    '[12:04:16] [OpenRouter] Generated personalized outreach email via Gemini',
    '[12:04:18] [Vercel] Compiled and deployed preview site: nova-dental.app',
    '[12:04:20] [Meta API] Dispatched WhatsApp link preview to +13125550192',
    '[12:04:22] [Mailgun] Dispatched cold email outreach to info@novadental.com',
  ]);
  const logContainerRef = useRef<HTMLDivElement>(null);

  // Intersection observer for pausing animations off-screen
  const [isSectionVisible, setIsSectionVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsSectionVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.1 }
    );
    
    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }
    
    return () => observer.disconnect();
  }, []);

  // Live activity logging simulator (runs only when activeTab is 'activity' and section is visible)
  useEffect(() => {
    if (activeTab !== 'activity' || !isSectionVisible) return;

    const pipelineSteps = [
      () => `[${new Date().toLocaleTimeString()}] [Apify] Started Google Maps scrape actor`,
      () => `[${new Date().toLocaleTimeString()}] [Apify] Fetched 12 dental clinic leads in Chicago`,
      () => `[${new Date().toLocaleTimeString()}] [Scorer] Scored lead: Chicago Family Dental (+75pts qualified)`,
      () => `[${new Date().toLocaleTimeString()}] [OpenRouter] Formulating custom email copy targeting Alex`,
      () => `[${new Date().toLocaleTimeString()}] [Vercel] Deploying HTML static frame preview to Vercel CDN`,
      () => `[${new Date().toLocaleTimeString()}] [Meta API] Sending WhatsApp preview template to +13125550993`,
      () => `[${new Date().toLocaleTimeString()}] [Mailgun] Sending cold outreach email with preview link`,
    ];

    const interval = setInterval(() => {
      const idx = Math.floor(Math.random() * pipelineSteps.length);
      const stepFn = pipelineSteps[idx];
      if (stepFn) {
        const randomStep = stepFn();
        setLogs(prev => {
          const next = [...prev, randomStep];
          // Keep logs size reasonable
          if (next.length > 20) {
            next.shift();
          }
          return next;
        });
      }

      // Auto scroll logs window
      setTimeout(() => {
        if (logContainerRef.current) {
          logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
        }
      }, 50);
    }, 2800);

    return () => clearInterval(interval);
  }, [activeTab, isSectionVisible]);

  // GSAP Entrance reveals & Parallax Scroll
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      if (prefersReducedMotion) {
        // Instant visual resets for reduced motion profiles
        gsap.set('.dm-privacy-reveal', { opacity: 1, y: 0, scale: 1 });
        if (mockupRef.current) {
          mockupRef.current.style.transform = 'rotateX(-6deg) rotateY(4deg)';
        }
        return;
      }

      // 1. Branding Header reveals
      gsap.fromTo(
        '.dm-privacy-reveal-group > *',
        { y: 40, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          ease: 'power3.out',
          stagger: 0.15,
          scrollTrigger: {
            trigger: headingGroupRef.current,
            start: 'top 85%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      // 2. Vault Mockup Entrance
      if (mockupWrapperRef.current) {
        gsap.fromTo(
          mockupWrapperRef.current,
          { y: 80, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 1.0,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: mockupWrapperRef.current,
              start: 'top 80%',
              toggleActions: 'play none none reverse',
            },
          }
        );

        // Desktop only parallax drift
        ScrollTrigger.matchMedia({
          '(min-width: 1024px)': () => {
            gsap.to(mockupWrapperRef.current, {
              yPercent: -6,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.5,
              },
            });
          },
        });
      }

      // 3. Bottom value cards reveal
      gsap.fromTo(
        '.dm-privacy-value-card',
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          ease: 'power3.out',
          stagger: 0.12,
          scrollTrigger: {
            trigger: bottomRowRef.current,
            start: 'top 92%',
            toggleActions: 'play none none reverse',
          },
        }
      );

    }, section);

    return () => ctx.revert();
  }, []);

  // 3D Card tilt handler (desktop only)
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!mockupRef.current || !glowRef.current) return;
    
    // Check pointer type
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (!isFinePointer) return;

    const card = mockupRef.current;
    const glow = glowRef.current;
    const rect = card.getBoundingClientRect();
    
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Calculate rotation (-3 to +3 degrees)
    const rotateY = ((x / rect.width) - 0.5) * 6;
    const rotateX = ((y / rect.height) - 0.5) * -6;

    // Apply rotation
    gsap.to(card, {
      rotateX: rotateX,
      rotateY: rotateY,
      duration: 0.35,
      ease: 'power2.out',
    });

    // Animate glow spot position
    glow.style.background = `radial-gradient(circle at ${x}px ${y}px, rgba(255, 229, 102, 0.06) 0%, transparent 60%)`;
    gsap.to(glow, { opacity: 1, duration: 0.2 });
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (!mockupRef.current || !glowRef.current) return;
    
    const card = mockupRef.current;
    const glow = glowRef.current;

    // Return to default tilted position elastically
    gsap.to(card, {
      rotateX: -6,
      rotateY: 4,
      duration: 0.6,
      ease: 'elastic.out(1, 0.6)',
    });

    gsap.to(glow, { opacity: 0, duration: 0.3 });
  }, []);

  // Tab switching handler
  const handleTabChange = (tab: TabType) => {
    if (tab === activeTab) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setActiveTab(tab);
      return;
    }

    // GSAP Cross-fade transition
    const contentPanel = document.querySelector('.dm-mockup-content-panel');
    if (contentPanel) {
      gsap.to(contentPanel, {
        opacity: 0,
        y: -6,
        duration: 0.15,
        ease: 'power2.in',
        onComplete: () => {
          setActiveTab(tab);
          gsap.fromTo(
            contentPanel,
            { opacity: 0, y: 6 },
            { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' }
          );
        },
      });
    } else {
      setActiveTab(tab);
    }
  };

  // Start Key Addition Simulation Flow
  const triggerAddKeyFlow = () => {
    setIsModalOpen(true);
    setModalKeyInput('');
    setIsTypingSimulated(true);
    setIsEncrypting(false);

    // Simulated typing sequence
    const dummyKeys: Record<string, string> = {
      'OpenAI': 'sk-proj-U8dfG5k9eR23jKwLm901aQxT',
      'Anthropic': 'sk-ant-api03-K9h8g2f3d4s5a6pL',
      'Gemini': 'AIzaSyCh4G9_f23L-d9kLmW39z1P',
      'Apify': 'apify_sec_T92kL90d8s27kLm19xP4',
    };

    const targetKey = dummyKeys[modalProvider] || dummyKeys['Gemini'] || '';
    let currentIdx = 0;
    
    const typingInterval = setInterval(() => {
      setModalKeyInput(prev => prev + targetKey.charAt(currentIdx));
      currentIdx++;
      
      if (currentIdx >= targetKey.length) {
        clearInterval(typingInterval);
        setIsTypingSimulated(false);
      }
    }, 50);

    return () => clearInterval(typingInterval);
  };

  // Save Simulated Key Handler
  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalKeyInput) return;

    setIsEncrypting(true);

    // Cryptographic Lock animation timings
    setTimeout(() => {
      // Add key to state list
      const newKeyId = modalProvider.toLowerCase().replace(/\s/g, '-');
      const newKeyItem: APIKeyItem = {
        id: newKeyId,
        name: modalProvider,
        description: `Custom ${modalProvider} API credentials`,
        status: 'active',
      };
      
      setApiKeys(prev => {
        // Replace existing or append
        const existsIdx = prev.findIndex(k => k.id === newKeyId);
        if (existsIdx > -1) {
          const updated = [...prev];
          updated[existsIdx] = newKeyItem;
          return updated;
        }
        return [...prev, newKeyItem];
      });

      setIsEncrypting(false);
      setIsModalOpen(false);

      // Flash Key List row insertion bounce
      setTimeout(() => {
        const newRow = document.querySelector(`.dm-key-row-${newKeyId}`);
        if (newRow) {
          gsap.fromTo(
            newRow,
            { scale: 1.05, filter: 'brightness(1.5)' },
            { scale: 1, filter: 'brightness(1)', duration: 0.5, ease: 'back.out(1.2)' }
          );
        }
      }, 100);

    }, 1200);
  };

  return (
    <section
      ref={sectionRef}
      className="dm-landing relative flex flex-col justify-center items-center py-12 lg:py-16 px-6 overflow-hidden min-h-screen"
      style={{ contain: 'layout style', backgroundColor: '#000000' }}
    >
      {/* Custom Scrollbar Styles for Mockup Panel */}
      <style dangerouslySetInnerHTML={{__html: `
        .dm-mockup-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .dm-mockup-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .dm-mockup-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 229, 102, 0.15);
          border-radius: 2px;
        }
        .dm-mockup-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 229, 102, 0.35);
        }
      `}} />

      {/* Film Grain & Atmosphere Glow */}
      <div className="absolute inset-0 pointer-events-none z-1 bg-repeat bg-[url('data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E')] opacity-[0.03] mix-blend-overlay" />
      <div className="absolute inset-0 pointer-events-none z-1 bg-[radial-gradient(ellipse_at_50%_50%,rgba(255,229,102,0.04),transparent_60%)]" />
      <GridBackground opacity={0.03} className="z-[1]" />

      {/* Scene Index Indicator */}
      <div
        className="absolute top-8 left-8 text-[var(--dm-text-muted)] tracking-widest opacity-50 z-10 text-xs font-medium"
        style={{ fontFamily: 'var(--dm-font-display)' }}
      >
        05 / 07
      </div>

      <div className="max-w-[var(--dm-max-width)] w-full flex flex-col items-center relative z-10">
        
        {/* Main Content Split Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center w-full mb-10">
          
          {/* LEFT COLUMN: BRANDING & HEADLINE */}
          <div className="lg:col-span-5 flex flex-col items-start text-left dm-privacy-reveal-group">

            {/* Headline */}
            <div ref={headingGroupRef} className="dm-privacy-reveal mb-4">
              <h2 className="font-extrabold leading-[1.08] text-[var(--dm-text-primary)]" style={{ fontFamily: 'var(--dm-font-display)', fontSize: 'clamp(2rem, 3.5vw, 3.6rem)' }}>
                <span className="dm-gradient-text block mb-0.5">BYOK.</span>
                <span className="block mb-0.5">Your keys.</span>
                <span className="block">Your advantage.</span>
              </h2>
            </div>

            {/* Subheading */}
            <p className="dm-privacy-reveal text-[var(--dm-text-body)] text-sm md:text-base mb-5 max-w-[460px] leading-relaxed">
              Bring your own API keys and power ClientHunter Pro with your own credentials.
            </p>

            {/* Highlight Badges */}
            <div className="dm-privacy-reveal flex flex-wrap gap-2.5 mb-5 w-full">
              {[
                { label: 'Maximum Privacy', icon: Shield },
                { label: 'Zero Markups', icon: TrendingDown },
                { label: 'Full Data Ownership', icon: Database },
              ].map((badge, idx) => {
                const Icon = badge.icon;
                return (
                  <div 
                    key={idx}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[rgba(24,25,18,0.4)] border border-[rgba(160,159,122,0.1)] text-xs text-[var(--dm-text-primary)]"
                  >
                    <Icon size={14} className="text-[var(--dm-accent-coral)]" />
                    <span className="font-semibold">{badge.label}</span>
                  </div>
                );
              })}
            </div>

            {/* Callout Box */}
            <div 
              ref={calloutRef}
              className="dm-privacy-reveal dm-glass p-4 rounded-xl flex items-start gap-3 border border-[rgba(160,159,122,0.15)] bg-[rgba(24,25,18,0.5)] w-full max-w-[480px]"
            >
              <div className="p-2 rounded-lg bg-[rgba(255,229,102,0.05)] border border-[rgba(255,229,102,0.1)] text-[var(--dm-accent-amber)] mt-0.5">
                <ShieldCheck size={18} />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-[var(--dm-text-primary)] mb-0.5" style={{ fontFamily: 'var(--dm-font-display)' }}>
                  Your keys stay in your database.
                </h4>
                <p className="text-xs text-[var(--dm-text-muted)] leading-relaxed">
                  Stored securely in your isolated User Supabase settings table. Completely decoupled from ClientHunter Pro control.
                </p>
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: INTERACTIVE BYOK VAULT MOCKUP */}
          <div 
            ref={mockupWrapperRef}
            className="lg:col-span-7 w-full flex justify-center perspective-[1200px]"
          >
            <div
              ref={mockupRef}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              className="dm-card-glass w-full max-w-[570px] aspect-[16/10] flex overflow-hidden border border-[rgba(160,159,122,0.15)] bg-[rgba(18,19,18,0.5)] shadow-2xl relative"
              style={{
                transform: 'rotateX(-6deg) rotateY(4deg)',
                transformStyle: 'preserve-3d',
                backfaceVisibility: 'hidden',
              }}
            >
              {/* Tilt Spot Glow Layer */}
              <div 
                ref={glowRef} 
                className="absolute inset-0 pointer-events-none opacity-0 transition-opacity duration-300 z-1" 
              />

              {/* Sidebar Tabs */}
              <div className="w-[150px] bg-[#161711]/60 border-r border-[#26271c] p-3 flex flex-col justify-between relative z-10 select-none">
                <div className="space-y-3">
                  {/* Vault Header Title */}
                  <div className="flex items-center gap-1.5 px-1 pb-2 border-b border-[#26271c]">
                    <div className="w-6 h-6 rounded-md bg-[rgba(255,229,102,0.08)] border border-[rgba(255,229,102,0.15)] flex items-center justify-center text-[var(--dm-accent-amber)]">
                      <Key size={12} />
                    </div>
                    <span className="text-xs font-bold text-[var(--dm-text-primary)] tracking-wide" style={{ fontFamily: 'var(--dm-font-display)' }}>
                      BYOK Vault
                    </span>
                  </div>

                  {/* Navigation List */}
                  <nav className="space-y-1">
                    {[
                      { id: 'keys', label: 'API Keys', icon: Key },
                      { id: 'usage', label: 'Usage', icon: BarChart3 },
                      { id: 'activity', label: 'Activity', icon: Activity },
                      { id: 'security', label: 'Security', icon: Shield },
                    ].map(tab => {
                      const Icon = tab.icon;
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => handleTabChange(tab.id as TabType)}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all text-left relative ${
                            isActive 
                              ? 'text-[var(--dm-accent-amber)] bg-[rgba(255,229,102,0.06)] border-l-2 border-[var(--dm-accent-amber)] rounded-l-none'
                              : 'text-[var(--dm-text-muted)] hover:text-[var(--dm-text-body)] hover:bg-white/[0.02]'
                          }`}
                        >
                          <Icon size={14} className={isActive ? 'text-[var(--dm-accent-amber)]' : 'text-[var(--dm-text-muted)]'} />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </nav>
                </div>

                {/* Sidebar Footer Indicator */}
                <div className="px-2 pt-2 border-t border-[#26271c]">
                  <div className="flex items-center gap-1.5 text-[8px] uppercase tracking-wider text-[var(--dm-accent-coral)] font-bold">
                    <span className="w-1 h-1 rounded-full bg-emerald-400 animate-ping" />
                    <span>Vault Synced</span>
                  </div>
                </div>
              </div>

              {/* Main Content Area */}
              <div className="flex-1 p-4 flex flex-col justify-between overflow-hidden bg-[rgba(18,19,12,0.35)] relative z-10">
                
                {/* Header status bar */}
                <div className="flex items-center justify-between border-b border-[#26271c] pb-2.5 mb-3 text-[10px] text-[var(--dm-text-muted)]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span className="font-semibold text-white/70">All keys stored locally</span>
                  </div>
                  <div className="flex items-center gap-1 px-1.5 py-0.5 rounded border border-[rgba(255,229,102,0.2)] bg-[rgba(255,229,102,0.05)] text-[var(--dm-accent-amber)] font-bold text-[8px]">
                    <Lock size={8} /> ENCRYPTED
                  </div>
                </div>

                {/* Display Panels */}
                <div className="flex-1 relative overflow-y-auto dm-mockup-content-panel dm-mockup-scrollbar pr-1">
                  
                  {/* TAB 1: API KEYS LIST */}
                  {activeTab === 'keys' && (
                    <div className="space-y-2">
                      {apiKeys.map(key => (
                        <div
                          key={key.id}
                          className={`dm-key-row-${key.id} flex items-center justify-between py-2.5 px-3 rounded-xl bg-[rgba(24,25,18,0.7)] border border-white/5 hover:border-white/10 transition-colors`}
                        >
                          <div className="flex flex-col text-left">
                            <span className="text-xs font-bold text-[var(--dm-text-primary)]" style={{ fontFamily: 'var(--dm-font-display)' }}>
                              {key.name}
                            </span>
                            <span className="text-[10px] text-[var(--dm-text-muted)] mt-0.5 max-w-[240px] truncate">
                              {key.description}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <span className="flex items-center gap-1 text-[9px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                              <span className="w-1 h-1 rounded-full bg-emerald-400" />
                              <span>Active</span>
                            </span>
                          </div>
                        </div>
                      ))}

                      {/* Add key action trigger */}
                      <button
                        onClick={triggerAddKeyFlow}
                        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-[rgba(255,229,102,0.25)] hover:border-[rgba(255,229,102,0.5)] bg-[rgba(255,229,102,0.02)] text-xs font-semibold text-[var(--dm-accent-amber)] hover:bg-[rgba(255,229,102,0.05)] transition-all cursor-pointer"
                      >
                        <Plus size={14} />
                        <span>Add New API Key</span>
                      </button>
                    </div>
                  )}

                  {/* TAB 2: COST USAGE SAVINGS */}
                  {activeTab === 'usage' && (
                    <div className="space-y-3.5">
                      {/* Metric summary */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-2.5 rounded-xl border border-white/5 bg-[rgba(24,25,18,0.7)] text-left">
                          <span className="text-[10px] text-[var(--dm-text-muted)] font-semibold uppercase tracking-wider block">SaaS Markup Cost</span>
                          <span className="text-lg font-bold text-rose-400 font-mono block mt-0.5">$150.00</span>
                          <span className="text-[9px] text-white/30">typical platform pricing</span>
                        </div>
                        <div className="p-2.5 rounded-xl border border-[rgba(179,179,71,0.2)] bg-[rgba(179,179,71,0.05)] text-left">
                          <span className="text-[10px] text-[var(--dm-accent-coral)] font-semibold uppercase tracking-wider block">Raw BYOK Costs</span>
                          <span className="text-lg font-bold text-emerald-400 font-mono block mt-0.5">$0.00</span>
                          <span className="text-[9px] text-emerald-400/50 font-semibold flex items-center gap-0.5">
                            <TrendingDown size={10} /> Save $150.00 (100%)
                          </span>
                        </div>
                      </div>

                      {/* Bar charts */}
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold text-[var(--dm-text-primary)] uppercase tracking-wider block text-left">
                          Weekly API Cost Breakdown
                        </span>
                        
                        {[
                          { label: 'Apify Maps Scraper ($5/mo free)', cost: '$0.00', pct: 4, color: 'bg-[var(--dm-accent-coral)]' },
                          { label: 'OpenRouter AI (Free Models)', cost: '$0.00', pct: 4, color: 'bg-[var(--dm-accent-amber)]' },
                          { label: 'Vercel Preview Hosting (Free Tier)', cost: '$0.00', pct: 4, color: 'bg-white/20' },
                          { label: 'Mailgun (100 emails/day free)', cost: '$0.00', pct: 4, color: 'bg-[var(--dm-accent-sage)]' },
                        ].map((bar, idx) => (
                          <div key={idx} className="space-y-0.5 text-left">
                            <div className="flex justify-between text-[10px]">
                              <span className="text-white/80 font-medium">{bar.label}</span>
                              <span className="font-mono text-[var(--dm-accent-amber)] font-bold">{bar.cost}</span>
                            </div>
                            <div className="w-full h-1 rounded-full bg-white/5 overflow-hidden">
                              <div className={`h-full ${bar.color} rounded-full`} style={{ width: `${bar.pct}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* TAB 3: LIVE ACTIVITY LOGS */}
                  {activeTab === 'activity' && (
                    <div 
                      ref={logContainerRef}
                      className="bg-black/45 border border-white/5 rounded-xl p-3 font-mono text-[10px] text-white/70 space-y-1.5 min-h-[140px] max-h-[150px] overflow-y-auto text-left dm-mockup-scrollbar"
                    >
                      <div className="text-[9px] text-[var(--dm-accent-amber)] border-b border-white/5 pb-1 mb-2 font-bold flex justify-between">
                        <span>📋 PIPELINE EVENT AGENT STREAM</span>
                        <span className="text-emerald-400">ACTIVE</span>
                      </div>
                      
                      {logs.map((log, idx) => {
                        let colorClass = 'text-white/60';
                        if (log.includes('[Apify]')) colorClass = 'text-[var(--dm-accent-coral)]';
                        if (log.includes('[Scorer]')) colorClass = 'text-amber-400';
                        if (log.includes('[OpenRouter]')) colorClass = 'text-emerald-400';
                        if (log.includes('[Vercel]')) colorClass = 'text-white/80';
                        if (log.includes('[Meta API]') || log.includes('[Mailgun]')) colorClass = 'text-[var(--dm-accent-sage)]';

                        return (
                          <div key={idx} className={`${colorClass} leading-relaxed leading-normal`}>
                            {log}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* TAB 4: DECOUPLED SECURITY STATE */}
                  {activeTab === 'security' && (
                    <div className="space-y-3.5 text-left">
                      <div className="p-3.5 rounded-xl bg-[rgba(24,25,18,0.6)] border border-white/5 space-y-2">
                        <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                          <ServerOff size={14} className="text-[var(--dm-accent-coral)]" />
                          <span>Decoupled SaaS Architecture</span>
                        </h5>
                        <p className="text-[10px] text-[var(--dm-text-muted)] leading-relaxed">
                          Your scraped leads, outreach records, call settings, and custom credentials reside entirely in your personal Supabase project database. The ClientHunter platform administration never holds keys or user records.
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-[rgba(24,25,18,0.6)] border border-white/5 space-y-2">
                        <h5 className="text-xs font-bold text-white flex items-center gap-1.5">
                          <FileJson size={14} className="text-[var(--dm-accent-amber)]" />
                          <span>AES-GCM Encryption Protocol</span>
                        </h5>
                        <p className="text-[10px] text-[var(--dm-text-muted)] leading-relaxed">
                          Credentials entered client-side are encrypted inside the browser using industry-standard AES-GCM cryptography before database synchronization. Keys are passed dynamically to search/calling tasks only on demand.
                        </p>
                      </div>
                    </div>
                  )}

                </div>

                {/* API Status indicator footer */}
                <div className="border-t border-[#26271c] pt-2 mt-4 flex justify-between items-center text-[9px] text-[var(--dm-text-muted)]">
                  <span>DB Instance: clienthunter_byok_main</span>
                  <span className="font-mono text-[var(--dm-accent-sage)] font-bold">API STATUS: 200 OK</span>
                </div>

              </div>

              {/* SIMULATED ADD KEY DIALOG MODAL */}
              {isModalOpen && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0d0e0a]/80 backdrop-blur-md p-6">
                  <div className="bg-[#181912] border border-[#2c2e21] rounded-2xl p-5 w-full max-w-[340px] relative shadow-2xl animate-fade-in text-left">
                    
                    {/* Close modal */}
                    <button 
                      onClick={() => setIsModalOpen(false)}
                      disabled={isEncrypting}
                      className="absolute top-4 right-4 text-[var(--dm-text-muted)] hover:text-white cursor-pointer disabled:opacity-50"
                    >
                      <X size={16} />
                    </button>

                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-8 h-8 rounded-lg bg-[rgba(255,229,102,0.08)] border border-[rgba(255,229,102,0.2)] flex items-center justify-center text-[var(--dm-accent-amber)]">
                        <Plus size={16} />
                      </div>
                      <h4 className="text-xs font-bold text-white tracking-wide" style={{ fontFamily: 'var(--dm-font-display)' }}>
                        Add API Key
                      </h4>
                    </div>

                    <form onSubmit={handleSaveKey} className="space-y-4">
                      {/* Provider selection */}
                      <div className="space-y-1.5">
                        <label className="text-[9px] uppercase tracking-wider text-[var(--dm-text-muted)] font-bold">
                          Select API Provider
                        </label>
                        <select
                          value={modalProvider}
                          onChange={(e) => {
                            setModalProvider(e.target.value);
                            setIsTypingSimulated(true);
                          }}
                          disabled={isEncrypting}
                          className="w-full bg-[#12130c] border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-[var(--dm-accent-amber)]"
                        >
                          <option value="OpenRouter">OpenRouter (GPT/Gemini outreach)</option>
                          <option value="Apify">Apify (Google Maps scraping)</option>
                          <option value="Vercel">Vercel (Website deployments)</option>
                          <option value="Gemini">Gemini Live (Voice AI Calls)</option>
                        </select>
                      </div>

                      {/* API key value input */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center">
                          <label className="text-[9px] uppercase tracking-wider text-[var(--dm-text-muted)] font-bold">
                            API Key / Token
                          </label>
                          {isTypingSimulated && (
                            <span className="text-[8px] text-[var(--dm-accent-amber)] animate-pulse">
                              typing mock key...
                            </span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={modalKeyInput}
                          onChange={(e) => setModalKeyInput(e.target.value)}
                          disabled={isEncrypting || isTypingSimulated}
                          placeholder="Paste API credential key"
                          className="w-full bg-[#12130c] border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-[var(--dm-accent-amber)] font-mono"
                        />
                      </div>

                      {/* Client-side Encryption notice */}
                      <div className="p-2.5 rounded-lg bg-[rgba(255,229,102,0.03)] border border-[rgba(255,229,102,0.1)] flex items-center gap-2 text-[9px] text-[var(--dm-accent-amber)]">
                        <Lock size={12} className="shrink-0" />
                        <span className="font-semibold">AES-GCM client-side encryption active</span>
                      </div>

                      {/* Form Actions */}
                      <div className="flex gap-2.5 pt-2">
                        <button
                          type="button"
                          onClick={() => setIsModalOpen(false)}
                          disabled={isEncrypting}
                          className="flex-1 bg-[#202119] hover:bg-[#2b2d22] border border-white/5 rounded-lg py-2 text-xs font-semibold text-[var(--dm-text-body)] text-center cursor-pointer transition-colors disabled:opacity-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isEncrypting || !modalKeyInput}
                          data-cursor="button-filled"
                          className="dm-privacy-save-btn flex-1 bg-[var(--dm-accent-amber)] text-[#12130c] rounded-lg py-2 text-xs font-bold text-center cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          {isEncrypting ? (
                            <>
                              <span className="w-3.5 h-3.5 border-2 border-[#12130c] border-t-transparent rounded-full animate-spin" />
                              <span>Saving...</span>
                            </>
                          ) : (
                            <>
                              <Check size={14} />
                              <span>Save Key</span>
                            </>
                          )}
                        </button>
                      </div>

                    </form>

                  </div>
                </div>
              )}

            </div>
          </div>

        </div>

        {/* BOTTOM ROW: VALUE CARDS (4 COLUMNS) */}
        <div 
          ref={bottomRowRef}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 w-full mt-4 lg:mt-6"
        >
          {[
            {
              title: 'Client-Side Encrypted',
              description: 'Keys are encrypted in your local browser settings and synchronized directly to your own Supabase project.',
              icon: Lock,
            },
            {
              title: 'Zero Server Transit',
              description: 'Search, scraping, and email dispatch tasks route directly to providers—never through our servers.',
              icon: ServerOff,
            },
            {
              title: 'Zero Server Storage',
              description: 'We never store or access your API keys. Decoupled SaaS database architecture ensures total privacy.',
              icon: Database,
            },
            {
              title: 'Pay Providers Directly',
              description: 'You pay raw provider usage costs. No platform markup fees on scrapes, OpenAI calls, or email sends.',
              icon: DollarSign,
            },
          ].map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={idx}
                className="dm-privacy-value-card dm-glass p-4 lg:p-5 rounded-xl border border-[rgba(160,159,122,0.15)] bg-[rgba(24,25,18,0.4)] flex flex-col items-start text-left transition-all hover:-translate-y-1 hover:border-[rgba(255,229,102,0.25)] hover:shadow-lg"
              >
                <div className="w-8 h-8 rounded-lg bg-[rgba(255,229,102,0.04)] border border-[rgba(255,229,102,0.12)] flex items-center justify-center text-[var(--dm-accent-amber)] mb-3 shadow-sm">
                  <Icon size={16} />
                </div>
                <h3 className="text-xs font-extrabold text-[var(--dm-text-primary)] mb-1.5" style={{ fontFamily: 'var(--dm-font-display)' }}>
                  {card.title}
                </h3>
                <p className="text-[11px] text-[var(--dm-text-muted)] leading-relaxed">
                  {card.description}
                </p>
              </div>
            );
          })}
        </div>

      </div>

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
  );
}
