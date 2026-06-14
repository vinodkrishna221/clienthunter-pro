'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Target, Radar, Filter, Globe, Rocket, MessageSquare, Phone, Calendar, X } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

/**
 * ArchitectureScene — "03 / 06"
 *
 * Replaces SolutionScene and HowItWorksScene with a cinematic, scroll-driven
 * pipeline reveal. Version A: Cinematic Zoom Pipeline.
 */

interface NodeData {
  id: string;
  title: string;
  status: 'active' | 'coming-soon';
  icon: React.FC<any>;
  description: string;
  settledX: number;
}

const NODES: NodeData[] = [
  { id: 'niche', title: 'Define Your Niche', status: 'active', icon: Target, description: 'Specify your target audience and ideal client profile.', settledX: 60 },
  { id: 'discovery', title: 'AI Lead Discovery', status: 'active', icon: Radar, description: 'Our AI scans directories and databases to find matching leads.', settledX: 160 },
  { id: 'scoring', title: 'Lead Scoring & Qualification', status: 'active', icon: Filter, description: 'Automatically score leads based on intent and fit.', settledX: 260 },
  { id: 'website', title: 'Website Creation', status: 'active', icon: Globe, description: 'Generate high-converting landing pages tailored to each prospect.', settledX: 360 },
  { id: 'deploy', title: 'Auto-Deploy to Vercel', status: 'active', icon: Rocket, description: 'Deploy personalized pages instantly via Vercel.', settledX: 460 },
  { id: 'outreach', title: 'Outreach via WhatsApp & Email', status: 'active', icon: MessageSquare, description: 'Engage prospects automatically across multiple channels.', settledX: 560 },
  { id: 'voice', title: 'AI Voice Agent Calls', status: 'coming-soon', icon: Phone, description: 'Our AI voice agent calls leads to answer questions and qualify them.', settledX: 660 },
  { id: 'booking', title: 'Auto Appointment Booking', status: 'coming-soon', icon: Calendar, description: 'Automatically schedule meetings with qualified leads directly on your calendar.', settledX: 760 },
];

export default function ArchitectureScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const headingGroupRef = useRef<HTMLDivElement>(null);
  const subtitleRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subtextRef = useRef<HTMLParagraphElement>(null);
  
  const spotlightCardsRef = useRef<(HTMLDivElement | null)[]>([]);
  const settledNodesRef = useRef<(HTMLDivElement | null)[]>([]);
  const svgsRef = useRef<(SVGPathElement | null)[]>([]);
  const glowsRef = useRef<(HTMLDivElement | null)[]>([]);
  
  const [expandedNode, setExpandedNode] = useState<NodeData | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hasPointerFine, setHasPointerFine] = useState(false);

  // Check pointer fine on mount
  useEffect(() => {
    setHasPointerFine(window.matchMedia('(pointer: fine)').matches);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    // Accessibility bypass
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      // Just set final states and return
      gsap.set(headingGroupRef.current, { top: '24px', scale: 0.55 });
      gsap.set([subtitleRef.current, headlineRef.current, subtextRef.current], { opacity: 1, y: 0 });
      gsap.set(settledNodesRef.current, { autoAlpha: 1 });
      gsap.set(spotlightCardsRef.current, { autoAlpha: 0 });
      gsap.set(glowsRef.current, { autoAlpha: 0 });
      gsap.set(svgsRef.current, { strokeDashoffset: 0 });
      return;
    }

    let tl: gsap.core.Timeline;

    const ctx = gsap.context(() => {
      // Intersection Observer to enable/disable ScrollTrigger
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            ScrollTrigger.getById('arch-st')?.enable();
          } else {
            ScrollTrigger.getById('arch-st')?.disable();
          }
        });
      }, { rootMargin: '200px' });
      observer.observe(section);

      ScrollTrigger.matchMedia({
        // Desktop / Tablet Landscape
        '(min-width: 1024px)': () => {
          tl = gsap.timeline({
            scrollTrigger: {
              id: 'arch-st',
              trigger: section,
              pin: true,
              start: 'top top',
              end: '+=500%',
              scrub: 0.6,
              anticipatePin: 1,
            }
          });

          // GSAP timeline is defined in 5.0 units. 
          // 1 scroll unit = 1 second in GSAP time since it's scrubbed.

          // Initial setup (Phase 0)
          gsap.set(headingGroupRef.current, { top: '60vh', scale: 1.0 });
          gsap.set([subtitleRef.current, headlineRef.current, subtextRef.current], { opacity: 0, y: 40 });
          gsap.set(spotlightCardsRef.current, { y: 60, opacity: 0, scale: 0.9, left: '50%', top: '45%', xPercent: -50, yPercent: -50, autoAlpha: 0 });
          gsap.set(glowsRef.current, { opacity: 0 });
          gsap.set(settledNodesRef.current, { autoAlpha: 0 });
          
          svgsRef.current.forEach(path => {
            if (path) {
              const length = path.getTotalLength();
              gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
            }
          });

          // Add will-change via onStart/onComplete where possible
          const setWillChange = (el: HTMLElement | null, val: string) => { if(el) el.style.willChange = val; };

          // Phase 1 — Heading Reveal & Pin (0.0 to 0.5)
          tl.to(subtitleRef.current, {
            y: 0, opacity: 1, duration: 0.15, ease: 'power3.out',
            onStart: () => setWillChange(subtitleRef.current, 'transform, opacity'),
            onComplete: () => setWillChange(subtitleRef.current, 'auto'),
            onReverseComplete: () => setWillChange(subtitleRef.current, 'auto'),
          }, 0.0);
          
          tl.to(headlineRef.current, {
            y: 0, opacity: 1, duration: 0.15, ease: 'power3.out',
            onStart: () => setWillChange(headlineRef.current, 'transform, opacity'),
            onComplete: () => setWillChange(headlineRef.current, 'auto'),
            onReverseComplete: () => setWillChange(headlineRef.current, 'auto'),
          }, 0.05);
          
          tl.to(subtextRef.current, {
            y: 0, opacity: 1, duration: 0.1, ease: 'power3.out',
            onStart: () => setWillChange(subtextRef.current, 'transform, opacity'),
            onComplete: () => setWillChange(subtextRef.current, 'auto'),
            onReverseComplete: () => setWillChange(subtextRef.current, 'auto'),
          }, 0.12);

          tl.to(headingGroupRef.current, {
            top: '24px', scale: 0.55, duration: 0.25, ease: 'power2.inOut',
            onStart: () => setWillChange(headingGroupRef.current, 'top, transform'),
            onComplete: () => setWillChange(headingGroupRef.current, 'auto'),
            onReverseComplete: () => setWillChange(headingGroupRef.current, 'auto'),
          }, 0.25);

          // Phases 2-9 — Node Spotlights
          NODES.forEach((node, i) => {
            const startT = 0.5 + i * 0.5;
            const subA = startT;
            const subB = startT + 0.25;
            const nodeEnd = startT + 0.5;

            const card = spotlightCardsRef.current[i];
            const glow = glowsRef.current[i];
            const settled = settledNodesRef.current[i];
            const svgPath = svgsRef.current[i - 1]; // Line from previous node
            
            if (!card || !glow || !settled) return;

            // Sub-phase A: Enter
            tl.to(card, {
              autoAlpha: 1, // handles display:none and opacity
              y: 0, opacity: 1, scale: 1.0, duration: 0.2, ease: 'power3.out',
              onStart: () => setWillChange(card, 'transform, opacity, left, top'),
            }, subA);

            tl.to(glow, {
              opacity: 1, duration: 0.15,
            }, subA);

            // Sub-phase B: Settle
            tl.to(card, {
              scale: 0.35, left: `${node.settledX}px`, top: '65%', opacity: 0.7, duration: 0.25, ease: 'power2.inOut',
            }, subB);
            
            // Swap to settled circle instantly at end of Sub-phase B
            tl.set(card, { autoAlpha: 0 }, nodeEnd);
            tl.set(settled, { autoAlpha: 1 }, nodeEnd);
            tl.call(() => setWillChange(card, 'auto'), [], nodeEnd);

            // Draw SVG connection line during sub-phase B
            if (svgPath) {
              tl.to(svgPath, {
                strokeDashoffset: 0, duration: 0.25, ease: 'power2.inOut'
              }, subB);
            }
          });

          // Phase 10 — Pipeline Pulse & Unpin (4.5 to 5.0)
          tl.to(settledNodesRef.current, {
            boxShadow: '0 0 20px rgba(255,229,102,0.4)',
            duration: 0.2,
            stagger: 0.06,
            ease: 'power2.inOut',
            yoyo: true,
            repeat: 1
          }, 4.5);

          tl.to(svgsRef.current, {
            strokeOpacity: 1.0,
            duration: 0.2,
            yoyo: true,
            repeat: 1
          }, 4.5);
          
          // Timeline ends at 5.0, ScrollTrigger unpins at progress 1.0 automatically.
        },
        
        // Tablet & Mobile
        '(max-width: 1023px)': () => {
          tl = gsap.timeline({
            scrollTrigger: {
              id: 'arch-st-mobile',
              trigger: section,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            }
          });
          // On mobile, just do simple reveals, no complex horizontal timeline
          gsap.set(headingGroupRef.current, { top: 0, scale: 1, position: 'relative' });
          gsap.set([subtitleRef.current, headlineRef.current, subtextRef.current], { opacity: 1, y: 0 });
          gsap.set(settledNodesRef.current, { autoAlpha: 1, position: 'relative', left: 0, transform: 'none', top: 0 });
          gsap.set(spotlightCardsRef.current, { display: 'none' });
          gsap.set(glowsRef.current, { display: 'none' });
          gsap.set('.dm-arch-lines', { display: 'none' });
        }
      });
    }, section);

    return () => ctx.revert();
  }, []);

  const handleNodeHover = useCallback((index: number, isEnter: boolean) => {
    if (!hasPointerFine) return;
    const settled = settledNodesRef.current[index];
    const node = NODES[index];
    if (!settled || !node) return;

    if (isEnter) {
      if (node.status === 'active') {
        gsap.to(settled, { scale: 1.28 /* 0.45/0.35 */, boxShadow: '0 0 20px rgba(255,229,102,0.4)', duration: 0.15 });
      }
      const tooltip = settled.querySelector('.dm-arch-tooltip');
      if (tooltip) gsap.to(tooltip, { autoAlpha: 1, y: -10, duration: 0.15 });
    } else {
      if (node.status === 'active') {
        gsap.to(settled, { scale: 1.0, boxShadow: 'none', duration: 0.15 });
      }
      const tooltip = settled.querySelector('.dm-arch-tooltip');
      if (tooltip) gsap.to(tooltip, { autoAlpha: 0, y: 0, duration: 0.15 });
    }
  }, [hasPointerFine]);

  const handleNodeClick = (node: NodeData) => {
    if (node.status === 'coming-soon') {
      setToastMessage('🚀 Coming Soon — Join the waitlist');
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }
    setExpandedNode(node);
  };

  useEffect(() => {
    if (expandedNode) {
      document.body.style.overflow = 'hidden';
      const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') setExpandedNode(null); };
      window.addEventListener('keydown', handleEsc);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleEsc);
      };
    }
  }, [expandedNode]);

  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        .dm-arch-section {
          background-color: var(--dm-bg, #12130C);
          position: relative;
          contain: layout style;
          min-height: 100vh;
          overflow: hidden;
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
          background: radial-gradient(ellipse at 50% 50%, rgba(255,229,102,0.06), transparent 60%);
          pointer-events: none;
          z-index: 1;
        }
        .dm-arch-scene-indicator {
          position: absolute;
          top: 8px;
          left: 8px;
          opacity: 0.5;
          font-family: var(--dm-font-display);
          color: var(--dm-text-muted);
          font-size: var(--dm-text-xs);
          letter-spacing: 0.1em;
          z-index: 10;
        }
        .dm-arch-heading-group {
          position: absolute;
          left: 0;
          right: 0;
          text-align: center;
          z-index: 20;
          transform-origin: top center;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .dm-arch-subtitle {
          font-family: var(--dm-font-display);
          font-size: var(--dm-text-xs);
          color: var(--dm-accent-sage);
          letter-spacing: 0.2em;
          text-transform: uppercase;
          margin-bottom: var(--dm-space-sm);
        }
        .dm-arch-headline {
          font-family: var(--dm-font-display);
          font-size: var(--dm-text-3xl);
          font-weight: 800;
          line-height: 1.1;
          color: var(--dm-text-primary);
        }
        .dm-arch-subtext {
          font-family: var(--dm-font-body);
          font-size: var(--dm-text-base);
          color: var(--dm-text-body);
          margin-top: var(--dm-space-md);
          max-width: 600px;
        }
        .dm-arch-pipeline-container {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          z-index: 5;
          contain: layout;
        }
        
        .dm-arch-spotlight-card {
          position: absolute;
          width: 280px;
          padding: 24px;
          border-radius: 1.5rem;
          background: rgba(24, 25, 18, 0.8);
          border: 1px solid var(--dm-border);
          backdrop-filter: blur(12px);
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }
        .dm-arch-spotlight-coming-soon {
          backdrop-filter: blur(4px);
          border: 1px dashed var(--dm-accent-sage);
        }
        .dm-arch-pill {
          border: 1px dashed var(--dm-accent-sage);
          border-radius: 9999px;
          color: var(--dm-accent-sage);
          background: rgba(179,179,71,0.1);
          padding: 4px 12px;
          font-size: 12px;
          margin-bottom: 12px;
        }
        .dm-arch-glow {
          position: absolute;
          width: 300px;
          height: 300px;
          background: radial-gradient(circle, rgba(255, 229, 102, 0.15), transparent 70%);
          border-radius: 50%;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          pointer-events: none;
        }
        
        .dm-arch-settled-node {
          position: absolute;
          top: 65%;
          transform: translate(-50%, -50%);
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: rgba(24, 25, 18, 0.9);
          border: 1px solid var(--dm-border);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .dm-arch-settled-coming-soon {
          opacity: 0.5;
          border: 1px dashed rgba(160,159,122,0.2);
        }
        
        .dm-arch-tooltip {
          position: absolute;
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%);
          width: 260px;
          background: rgba(24, 25, 18, 0.95);
          backdrop-filter: blur(12px);
          border: 1px solid var(--dm-border);
          border-radius: 12px;
          padding: 16px;
          color: var(--dm-text-body);
          text-align: center;
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
          margin-bottom: 16px;
          z-index: 30;
        }
        .dm-arch-tooltip::after {
          content: '';
          position: absolute;
          top: 100%;
          left: 50%;
          margin-left: -6px;
          border-width: 6px;
          border-style: solid;
          border-color: var(--dm-border) transparent transparent transparent;
        }
        
        .dm-arch-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.6);
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          will-change: clip-path;
        }
        .dm-arch-modal {
          max-width: 520px;
          width: 90vw;
          max-height: 400px;
          background: rgba(24, 25, 18, 0.6);
          backdrop-filter: blur(30px) saturate(1.3);
          border: 1px solid var(--dm-border-subtle);
          border-radius: 1.5rem;
          padding: 32px;
          position: relative;
        }
        .dm-arch-modal-close {
          position: absolute;
          top: 16px;
          right: 16px;
          background: none;
          border: none;
          color: var(--dm-text-muted);
          cursor: pointer;
        }
        .dm-arch-toast {
          position: fixed;
          bottom: 32px;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(24, 25, 18, 0.9);
          border: 1px solid var(--dm-accent-sage);
          color: var(--dm-text-primary);
          padding: 12px 24px;
          border-radius: 9999px;
          z-index: 1000;
          animation: fadeinout 3s forwards;
        }
        
        @keyframes fadeinout {
          0% { opacity: 0; transform: translate(-50%, 20px); }
          10% { opacity: 1; transform: translate(-50%, 0); }
          90% { opacity: 1; transform: translate(-50%, 0); }
          100% { opacity: 0; transform: translate(-50%, 20px); }
        }

        /* Mobile specific overrides */
        @media (max-width: 1023px) {
          .dm-arch-pipeline-container {
            position: relative;
            display: flex;
            flex-direction: column;
            gap: 24px;
            padding: 40px 20px;
            align-items: center;
          }
          .dm-arch-settled-node {
            position: relative;
            top: auto;
            left: auto;
            transform: none !important;
            margin: 0 auto;
            width: 36px;
            height: 36px;
          }
          .dm-arch-heading-group {
            position: relative;
            margin-bottom: 40px;
          }
        }
      `}} />

      <section ref={sectionRef} id="architecture" className="dm-arch-section">
        <div className="dm-arch-bg-grain" />
        <div className="dm-arch-bg-glow" />
        
        <div className="dm-arch-scene-indicator">03 / 06</div>

        <div className="dm-arch-heading-group" ref={headingGroupRef}>
          <div className="dm-arch-subtitle" ref={subtitleRef}>The Pipeline</div>
          <h2 className="dm-arch-headline" ref={headlineRef}>
            <span className="dm-gradient-text">Find</span>, qualify, and <span className="dm-gradient-text">Close</span> on autopilot.
          </h2>
          <p className="dm-arch-subtext" ref={subtextRef}>
            Every lead flows through an intelligent pipeline that scores, prioritizes, and moves prospects from discovery to booked meeting — zero manual work.
          </p>
        </div>

        <div className="dm-arch-pipeline-container">
          {/* SVG Lines */}
          <svg className="dm-arch-lines" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 0 }}>
            <defs>
              <linearGradient id="arch-line-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--dm-accent-amber)" />
                <stop offset="100%" stopColor="var(--dm-accent-sage)" />
              </linearGradient>
            </defs>
            {NODES.map((node, i) => {
              if (i === 0) return null;
              const prevNode = NODES[i - 1];
              if (!prevNode) return null;
              const x1 = prevNode.settledX;
              const x2 = node.settledX;
              const y = '65%';
              const isComingSoon = node.status === 'coming-soon' || prevNode.status === 'coming-soon';
              return (
                <path
                  key={`line-${i}`}
                  ref={el => { svgsRef.current[i - 1] = el; }}
                  d={`M ${x1} 0 L ${x2} 0`}
                  style={{ transform: `translateY(${y})` }}
                  stroke={isComingSoon ? 'var(--dm-border)' : 'url(#arch-line-gradient)'}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray={isComingSoon ? "6 6" : "none"}
                  strokeOpacity={0.6}
                  fill="none"
                />
              );
            })}
          </svg>

          {/* Nodes */}
          {NODES.map((node, i) => {
            const Icon = node.icon;
            const isComingSoon = node.status === 'coming-soon';
            
            return (
              <div key={node.id} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                
                {/* Spotlight Glow */}
                <div 
                  ref={el => { glowsRef.current[i] = el; }} 
                  className="dm-arch-glow" 
                />

                {/* Spotlight Card (Initial State) */}
                <div 
                  ref={el => { spotlightCardsRef.current[i] = el; }} 
                  className={`dm-arch-spotlight-card ${isComingSoon ? 'dm-arch-spotlight-coming-soon' : ''}`}
                >
                  {isComingSoon && <div className="dm-arch-pill">🔒 Coming Soon</div>}
                  <Icon size={48} color="var(--dm-accent-amber)" style={{ opacity: isComingSoon ? 0.6 : 1, marginBottom: 16 }} />
                  <h3 style={{ fontFamily: 'var(--dm-font-display)', fontSize: '18px', color: 'var(--dm-text-primary)', marginBottom: 8, opacity: isComingSoon ? 0.6 : 1 }}>{node.title}</h3>
                  <p style={{ fontFamily: 'var(--dm-font-body)', fontSize: '14px', color: 'var(--dm-text-body)', opacity: isComingSoon ? 0.6 : 1 }}>{node.description}</p>
                </div>

                {/* Settled Node Circle (Final State) */}
                <div 
                  ref={el => { settledNodesRef.current[i] = el; }} 
                  className={`dm-arch-settled-node ${isComingSoon ? 'dm-arch-settled-coming-soon' : ''}`}
                  style={{ left: node.settledX, pointerEvents: 'auto' }}
                  onMouseEnter={() => handleNodeHover(i, true)}
                  onMouseLeave={() => handleNodeHover(i, false)}
                  onClick={() => handleNodeClick(node)}
                >
                  <Icon size={20} color="var(--dm-accent-amber)" />
                  
                  {/* Tooltip */}
                  <div className="dm-arch-tooltip">
                    {isComingSoon ? (
                      <span style={{ color: 'var(--dm-accent-sage)' }}>🔒 Coming Soon — Join the waitlist</span>
                    ) : (
                      <>
                        <div style={{ fontWeight: 'bold', color: 'var(--dm-text-primary)', marginBottom: 4 }}>{node.title}</div>
                        <div style={{ fontSize: '12px' }}>Click to view details</div>
                      </>
                    )}
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      </section>

      {/* Expanded Modal */}
      {expandedNode && (
        <div 
          className="dm-arch-modal-overlay" 
          onClick={(e) => { if(e.target === e.currentTarget) setExpandedNode(null) }}
          ref={(el) => {
            if (el && !el.dataset.animated) {
              el.dataset.animated = 'true';
              gsap.fromTo(el, { clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(100% at 50% 50%)', duration: 0.4, ease: 'power3.inOut' });
            }
          }}
        >
          <div className="dm-arch-modal">
            <button className="dm-arch-modal-close" onClick={() => setExpandedNode(null)}>
              <X size={24} />
            </button>
            <div style={{ color: 'var(--dm-accent-sage)', fontSize: '12px', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 16 }}>
              Step {NODES.findIndex(n => n.id === expandedNode.id) + 1} of 8
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
              <expandedNode.icon size={48} color="var(--dm-accent-amber)" />
              <h3 style={{ fontFamily: 'var(--dm-font-display)', fontSize: '24px', color: 'var(--dm-text-primary)' }}>{expandedNode.title}</h3>
            </div>
            <p style={{ fontFamily: 'var(--dm-font-body)', fontSize: '16px', color: 'var(--dm-text-body)', lineHeight: 1.6, marginBottom: 24 }}>
              {expandedNode.description}
            </p>
            <div style={{ width: '100%', height: '180px', background: '#000', borderRadius: '12px', overflow: 'hidden' }}>
              <video 
                src={`/videos/architecture/${expandedNode.id}-demo.webm`} 
                autoPlay loop muted playsInline 
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMessage && (
        <div className="dm-arch-toast">
          {toastMessage}
        </div>
      )}
    </>
  );
}
