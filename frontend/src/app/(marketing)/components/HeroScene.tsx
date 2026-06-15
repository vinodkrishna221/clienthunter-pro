'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { RadarShader } from './RadarShader';
import { MagneticButton } from './MagneticButton';

gsap.registerPlugin(ScrollTrigger);



export function HeroScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subheadlineRef = useRef<HTMLHeadingElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const scrollIndicatorRef = useRef<HTMLDivElement>(null);
  const shapesRef = useRef<HTMLDivElement>(null);

  // ── Page load choreography ──
  useEffect(() => {
    // Phase 5: prefers-reduced-motion check
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      // Make everything immediately visible without animation
      const allElements = [
        '.dm-hero-badge',
        '.dm-hero-descriptor',
        '.dm-landing header',
      ];
      gsap.set(allElements, { opacity: 1, y: 0, scale: 1, clearProps: 'all' });
      const words = headlineRef.current?.querySelectorAll('.dm-hero-word');
      if (words) gsap.set(words, { opacity: 1, y: 0, clearProps: 'all' });
      if (subheadlineRef.current) gsap.set(subheadlineRef.current, { opacity: 1, y: 0, clearProps: 'all' });
      if (ctaRef.current) gsap.set(ctaRef.current, { opacity: 1, y: 0, clearProps: 'all' });
      if (scrollIndicatorRef.current) gsap.set(scrollIndicatorRef.current, { opacity: 1, clearProps: 'all' });
      return;
    }

    // Animate header outside of the scoped context (since it's in the global layout)
    gsap.fromTo(
      '.dm-landing header',
      { y: -80, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' }
    );

    const ctx = gsap.context(() => {
      // Master timeline (no spring physics, duration 600ms)
      const tl = gsap.timeline({
        defaults: { ease: 'power2.out', duration: 0.6 },
      });

      // Radar shader canvas fades in
      tl.fromTo(
        '.dm-hero-shader',
        { opacity: 0 },
        { opacity: 1, duration: 0.8 },
        0
      );

      // 1. Badge fades in - 0ms delay
      tl.fromTo('.dm-hero-badge', { opacity: 0, scale: 0.95 }, { opacity: 1, scale: 1 }, 0);

      // 2. Headline words stagger up - 150ms delay
      const words = headlineRef.current?.querySelectorAll('.dm-hero-word');
      if (words && words.length > 0) {
        tl.fromTo(
          words,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.08,
          },
          0.15
        );
      }

      // 3. Sub-headline slides up - 500ms delay
      tl.fromTo(
        subheadlineRef.current,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1 },
        0.5
      );



      // 4. Descriptor text fades in - 700ms delay
      tl.fromTo(
        '.dm-hero-descriptor',
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0 },
        0.7
      );

      // 5. CTA buttons fade up - 900ms delay
      tl.fromTo(
        ctaRef.current,
        { opacity: 0, y: 15 },
        { opacity: 1, y: 0 },
        0.9
      );

      // 6. Scroll indicator fades in - 1100ms delay
      tl.fromTo(
        scrollIndicatorRef.current,
        { opacity: 0 },
        { opacity: 1 },
        1.1
      );

      // Phase 5: Floating shapes parallax — desktop only via matchMedia
      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px)', () => {
        if (shapesRef.current) {
          gsap.to(shapesRef.current, {
            yPercent: -20,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }
      });

      // Scroll indicator fades on first scroll
      if (scrollIndicatorRef.current) {
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: 'top top',
          end: '+=100',
          onUpdate: (self) => {
            if (scrollIndicatorRef.current) {
              scrollIndicatorRef.current.style.opacity = String(
                1 - self.progress * 3,
              );
            }
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  // ── Mouse tracking for Flashlight Grid ──
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      sectionRef.current.style.setProperty('--mouse-x', `${x}px`);
      sectionRef.current.style.setProperty('--mouse-y', `${y}px`);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="dm-noise bg-black relative flex flex-col items-center justify-center overflow-hidden"
      style={{ minHeight: '100dvh' }}
    >
      {/* Layer 1: Radar shader canvas */}
      <RadarShader className="dm-hero-shader absolute inset-0 z-0" />

      {/* SVG Filter Definition for Liquid/Electromagnetic Grid */}
      <svg width="0" height="0" className="absolute pointer-events-none">
        <filter id="liquidGrid" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence 
            type="fractalNoise" 
            baseFrequency="0.015 0.02" 
            numOctaves="2" 
            result="noise" 
            seed="1"
          >
            <animate attributeName="baseFrequency" dur="20s" values="0.015 0.02;0.02 0.015;0.015 0.02" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap 
            in="SourceGraphic" 
            in2="noise" 
            scale="15" 
            xChannelSelector="R" 
            yChannelSelector="G" 
          />
        </filter>
      </svg>

      {/* Layer 1.1: Subtle Grid Background (Interactive Flashlight + Liquid Warp) */}
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, 0.05) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.05) 1px, transparent 1px)
          `,
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(400px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), black 10%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(400px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), black 10%, transparent 100%)',
          filter: 'url(#liquidGrid)',
        }}
      />

      {/* Layer 1.5: Textures (Static bottom-left glow removed to follow radar sweep instead) */}
      <div
        className="pointer-events-none absolute inset-0 z-[3]"
        aria-hidden="true"
        style={{
          opacity: 0.035,
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
      />
      
      {/* Floating particles */}
      <div className="absolute inset-0 z-[4] pointer-events-none overflow-hidden" aria-hidden="true">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              width: '4px',
              height: '4px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 229, 102, 0.6)',
              boxShadow: '0 0 10px rgba(255, 229, 102, 0.8)',
              top: `${20 + i * 20}%`,
              left: `${15 + (i * 25) % 70}%`,
              animation: `dm-float ${10 + i * 2}s ease-in-out infinite ${i}s`,
            }}
          />
        ))}
      </div>

      {/* Layer 2: Floating ambient geometric shapes */}
      <div
        ref={shapesRef}
        aria-hidden="true"
        className="absolute inset-0 z-[5] pointer-events-none overflow-hidden"
      >
        <div style={{ position: 'absolute', top: '15%', left: '10%', width: 60, height: 60, border: '1px solid oklch(0.75 0.15 75 / 0.08)', transform: 'rotate(45deg)', animation: 'dm-float 8s ease-in-out infinite' }} />
        <div style={{ position: 'absolute', top: '25%', right: '15%', width: 40, height: 40, borderRadius: '50%', border: '1px solid oklch(0.65 0.18 30 / 0.06)', animation: 'dm-float 10s ease-in-out infinite 2s' }} />
        <div style={{ position: 'absolute', bottom: '30%', left: '20%', width: 100, height: 1, background: 'linear-gradient(90deg, transparent, oklch(0.68 0.06 155 / 0.1), transparent)', animation: 'dm-float 12s ease-in-out infinite 1s' }} />
      </div>

      {/* Layer 3: Content */}
      <div
        className="relative z-50"
        style={{
          position: 'relative',
          zIndex: 50,
          textAlign: 'center',
          maxWidth: 1200,
          padding: '120px 1.5rem 0',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {/* Badge */}
        <span
          className="dm-hero-badge inline-flex items-center gap-2"
          style={{
            border: '1px solid rgba(255, 229, 102, 0.35)',
            background: 'transparent',
            color: 'var(--dm-accent-amber)',
            borderRadius: '999px',
            padding: '4px 14px',
            fontSize: '12px',
            letterSpacing: '0.1em',
            marginBottom: '24px',
            opacity: 0,
          }}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" className="text-[var(--dm-accent-amber)]">
            <path d="M6 0L7.5 4.5L12 6L7.5 7.5L6 12L4.5 7.5L0 6L4.5 4.5L6 0Z" />
          </svg>
          Powered by AI
        </span>

        {/* Headline */}
        <h1
          ref={headlineRef}
          style={{
            fontFamily: 'var(--dm-font-display)',
            fontSize: 'clamp(28px, 4.5vw, 64px)', // Reduced slightly to prevent unwanted wrapping
            fontWeight: 800,
            lineHeight: 1.1,
            width: '100%',
            maxWidth: '1000px', // Increased width so line 2 can fully fit
            color: 'rgba(255,255,255,0.92)',
            textShadow: '0 2px 40px rgba(0,0,0,0.5)',
            margin: '0 auto',
          }}
        >
          <span style={{ whiteSpace: 'nowrap' }}>
            <span className="dm-hero-word inline-block">Your&nbsp;</span>
            <span className="dm-hero-word inline-block">next&nbsp;</span>
            <span className="dm-hero-word inline-block">client</span>
          </span>
          <br />
          <span style={{ display: 'inline-block' }}>
            <span className="dm-hero-word inline-block">is&nbsp;</span>
            <span className="dm-hero-word inline-block" style={{ color: 'var(--dm-accent-amber)' }}>already&nbsp;</span>
            <span className="dm-hero-word inline-block">out&nbsp;</span>
            <span className="dm-hero-word inline-block">there.</span>
          </span>
        </h1>

        {/* Elegant Divider */}
        <div
          ref={subheadlineRef}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
            margin: '32px 0 24px',
            opacity: 0,
          }}
        >
          <div style={{ width: '80px', height: '1px', background: 'linear-gradient(90deg, transparent, rgba(255, 229, 102, 0.4))' }} />
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--dm-accent-amber)" strokeWidth="1.5">
            <circle cx="12" cy="12" r="8" stroke="var(--dm-accent-amber)" strokeOpacity={0.4} />
            <circle cx="12" cy="12" r="2.5" fill="var(--dm-accent-amber)" />
            <line x1="12" y1="2" x2="12" y2="5" />
            <line x1="12" y1="19" x2="12" y2="22" />
            <line x1="2" y1="12" x2="5" y2="12" />
            <line x1="19" y1="12" x2="22" y2="12" />
          </svg>
          <div style={{ width: '80px', height: '1px', background: 'linear-gradient(-90deg, transparent, rgba(255, 229, 102, 0.4))' }} />
        </div>

        {/* Descriptor */}
        <p
          className="dm-hero-descriptor"
          style={{
            fontFamily: 'var(--dm-font-body)',
            fontSize: '18px',
            lineHeight: 1.7,
            maxWidth: 560,
            color: 'rgba(255,255,255,0.55)',
            opacity: 0,
          }}
        >
          AI-powered lead discovery, qualification, and voice outreach —<br/>
          running on autopilot while you focus on what you do best.
        </p>

        {/* CTA Buttons */}
        <div
          ref={ctaRef}
          className="dm-full-width-mobile"
          style={{
            marginTop: '40px',
            display: 'flex',
            gap: '16px',
            justifyContent: 'center',
            alignItems: 'center',
            flexWrap: 'wrap',
            opacity: 0,
          }}
        >
          <MagneticButton
            variant="filled"
            href="/waitlist"
            className="dm-full-width-mobile"
            onClick={(e) => {
              const el = document.getElementById('join-waitlist');
              if (el) {
                e.preventDefault();
                el.scrollIntoView({ behavior: 'smooth' });
              }
            }}
          >
            Join Waitlist →
          </MagneticButton>
          <MagneticButton
            variant="outlined"
            href="#architecture"
            className="dm-full-width-mobile"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('architecture')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            See How It Works
          </MagneticButton>
        </div>

        {/* Features Row */}
        <div 
          className="dm-hero-descriptor"
          style={{
            display: 'flex',
            gap: '32px',
            width: '100%',
            maxWidth: '900px',
            marginTop: '64px',
            justifyContent: 'center',
            flexWrap: 'wrap',
            opacity: 0,
          }}
        >
          {/* Feature 1 */}
          <div 
            className="flex gap-4 items-center text-left justify-center md:border-r border-white/10 pr-4"
            style={{ minHeight: '60px', flex: '1 1 240px' }}
          >
            <div 
              className="flex items-center justify-center flex-shrink-0"
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                border: '1px solid rgba(255, 229, 102, 0.35)',
                background: 'rgba(255, 229, 102, 0.08)',
                color: 'var(--dm-accent-amber)',
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="6" />
                <circle cx="12" cy="12" r="2" />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#fff' }}>Find Ideal Clients</div>
              <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>AI scans millions of signals</div>
            </div>
          </div>

          {/* Feature 2 */}
          <div 
            className="flex gap-4 items-center text-left justify-center md:border-r border-white/10 pr-4"
            style={{ minHeight: '60px', flex: '1 1 240px' }}
          >
            <div 
              className="flex items-center justify-center flex-shrink-0"
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                border: '1px solid rgba(255, 229, 102, 0.35)',
                background: 'rgba(255, 229, 102, 0.08)',
                color: 'var(--dm-accent-amber)',
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#fff' }}>Qualify Automatically</div>
              <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>Real-time lead scoring</div>
            </div>
          </div>

          {/* Feature 3 */}
          <div 
            className="flex gap-4 items-center text-left justify-center"
            style={{ minHeight: '60px', flex: '1 1 240px' }}
          >
            <div 
              className="flex items-center justify-center flex-shrink-0"
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                border: '1px solid rgba(255, 229, 102, 0.35)',
                background: 'rgba(255, 229, 102, 0.08)',
                color: 'var(--dm-accent-amber)',
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 12h3" />
                <path d="M21 12h-3" />
                <path d="M9 6v12" />
                <path d="M15 8v8" />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#fff' }}>Voice Outreach</div>
              <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>AI calls. You close.</div>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div
        ref={scrollIndicatorRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: '32px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '12px',
          opacity: 0,
        }}
      >
        {/* Mouse Outline */}
        <div
          style={{
            width: '20px',
            height: '32px',
            border: '2px solid rgba(255,255,255,0.35)',
            borderRadius: '12px',
            position: 'relative',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          {/* Animated Scroll Dot */}
          <div
            style={{
              width: '4px',
              height: '8px',
              backgroundColor: 'var(--dm-accent-amber)',
              borderRadius: '2px',
              position: 'absolute',
              top: '6px',
              animation: 'dm-scroll-dot-loop 2s ease-in-out infinite',
            }}
          />
        </div>
        <span
          style={{
            fontSize: '9px',
            letterSpacing: '0.25em',
            textTransform: 'uppercase',
            opacity: 0.5,
            color: 'rgba(255,255,255,0.9)',
            fontFamily: 'var(--dm-font-body)',
            fontWeight: 600,
            whiteSpace: 'nowrap',
          }}
        >
          SCROLL TO EXPLORE
        </span>
      </div>
    </section>
  );
}
