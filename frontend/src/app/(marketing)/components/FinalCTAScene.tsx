'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MagneticButton } from './MagneticButton';
import { GridBackground } from './GridBackground';

gsap.registerPlugin(ScrollTrigger);

/**
 * FinalCTAScene — Scene 7: Your Clients Are Waiting
 *
 * Full-circle closure. The bookend to the hero.
 * CSS-animated radar background (no WebGL), clip-path text reveals,
 * and a strong closing CTA.
 *
 * Skills applied:
 * - antigravity-design-expert: spatial depth, radial glow layers
 * - scroll-experience: clip-path text reveal, staggered element entrance
 * - copywriting: action-oriented CTA, trust line for risk reduction
 * - magic-animator: cinematic headline reveal, premium motion
 * - fixing-motion-performance: CSS keyframes for background (not JS),
 *   GSAP only for clip-path reveals (one-shot, compositor-friendly)
 * - frontend-design: $100M spatial mastery, negative space breathing
 */

export function FinalCTAScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const eyebrowRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLDivElement>(null);
  const line2Ref = useRef<HTMLDivElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const trustRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      if (prefersReducedMotion) {
        // Show all content statically
        [eyebrowRef, line1Ref, line2Ref, subRef, ctaRef, trustRef].forEach((ref) => {
          if (ref.current) {
            ref.current.style.opacity = '1';
            ref.current.style.transform = 'none';
          }
        });
        // Show all word spans
        section.querySelectorAll<HTMLElement>('.dm-cta-word').forEach((w) => {
          w.style.clipPath = 'inset(0 0% 0 0)';
          w.style.opacity = '1';
        });
        return;
      }

      const baseDelay = 0;
      const stagger = 0.2;

      // Eyebrow
      if (eyebrowRef.current) {
        const eyebrowEl = eyebrowRef.current;
        gsap.fromTo(
          eyebrowEl,
          { y: 30, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 65%',
              toggleActions: 'play none none reverse',
            },
            delay: baseDelay,
            onStart: () => { eyebrowEl.style.willChange = 'transform, opacity'; },
            onComplete: () => { eyebrowEl.style.willChange = 'auto'; },
          },
        );
      }

      // Line 1: "Stop hunting." — clip-path reveal
      const line1Words = line1Ref.current?.querySelectorAll('.dm-cta-word');
      if (line1Words && line1Words.length > 0) {
        gsap.fromTo(
          line1Words,
          { clipPath: 'inset(0 100% 0 0)', opacity: 1 },
          {
            clipPath: 'inset(0 0% 0 0)',
            opacity: 1,
            duration: 0.6,
            ease: 'power3.inOut',
            stagger: 0.04,
            scrollTrigger: {
              trigger: section,
              start: 'top 65%',
              toggleActions: 'play none none reverse',
            },
            delay: baseDelay + stagger + 0.3,
          },
        );
      }

      // Line 2: "Start attracting." — clip-path reveal, 0.3s after line 1
      const line2Words = line2Ref.current?.querySelectorAll('.dm-cta-word');
      if (line2Words && line2Words.length > 0) {
        gsap.fromTo(
          line2Words,
          { clipPath: 'inset(0 100% 0 0)', opacity: 1 },
          {
            clipPath: 'inset(0 0% 0 0)',
            opacity: 1,
            duration: 0.6,
            ease: 'power3.inOut',
            stagger: 0.04,
            scrollTrigger: {
              trigger: section,
              start: 'top 65%',
              toggleActions: 'play none none reverse',
            },
            delay: baseDelay + stagger * 2 + 0.6,
          },
        );
      }

      // Subheadline
      if (subRef.current) {
        const subEl = subRef.current;
        gsap.fromTo(
          subEl,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 65%',
              toggleActions: 'play none none reverse',
            },
            delay: baseDelay + stagger * 3 + 0.6,
            onStart: () => { subEl.style.willChange = 'transform, opacity'; },
            onComplete: () => { subEl.style.willChange = 'auto'; },
          },
        );
      }

      // CTA button
      if (ctaRef.current) {
        const ctaEl = ctaRef.current;
        gsap.fromTo(
          ctaEl,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 65%',
              toggleActions: 'play none none reverse',
            },
            delay: baseDelay + stagger * 4 + 0.6,
            onStart: () => { ctaEl.style.willChange = 'transform, opacity'; },
            onComplete: () => { ctaEl.style.willChange = 'auto'; },
          },
        );
      }

      // Trust line
      if (trustRef.current) {
        const trustEl = trustRef.current;
        gsap.fromTo(
          trustEl,
          { y: 10, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.5,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 65%',
              toggleActions: 'play none none reverse',
            },
            delay: baseDelay + stagger * 5 + 0.6,
            onStart: () => { trustEl.style.willChange = 'transform, opacity'; },
            onComplete: () => { trustEl.style.willChange = 'auto'; },
          },
        );
      }
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      style={{
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--dm-space-2xl) 1.5rem',
        background: '#000000',
      }}
    >
      {/* Scene number indicator */}
      <div
        className="absolute top-8 left-8"
        aria-hidden="true"
        style={{
          fontFamily: 'var(--dm-font-display)',
          fontSize: 'var(--dm-text-xs)',
          color: 'var(--dm-text-muted)',
          letterSpacing: '0.1em',
          opacity: 0.5,
          zIndex: 5,
        }}
      >
        07 / 07
      </div>

      {/* CSS Animated Radar Background — inward-converging glow */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      >
        <GridBackground opacity={0.03} className="z-[1]" />
        {/* Amber rotating ellipse — slow, 20s */}
        <div
          className="dm-cta-radar-1"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: '120%',
            height: '80%',
            transform: 'translate(-50%, -50%)',
            background:
              'radial-gradient(ellipse at center, oklch(0.75 0.15 75 / 0.06), transparent 60%)',
            opacity: 0.6,
            mixBlendMode: 'screen',
            animation: 'dm-cta-radar-rotate-1 20s linear infinite',
            willChange: 'transform',
          }}
        />
        {/* Coral rotating ellipse — medium, 14s */}
        <div
          className="dm-cta-radar-2"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: '90%',
            height: '110%',
            transform: 'translate(-50%, -50%)',
            background:
              'radial-gradient(ellipse at center, oklch(0.65 0.18 30 / 0.05), transparent 55%)',
            opacity: 0.5,
            mixBlendMode: 'screen',
            animation: 'dm-cta-radar-rotate-2 14s linear infinite reverse',
            willChange: 'transform',
          }}
        />
        {/* Sage rotating ellipse — slow, 30s */}
        <div
          className="dm-cta-radar-3"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: '100%',
            height: '100%',
            transform: 'translate(-50%, -50%)',
            background:
              'radial-gradient(ellipse at center, oklch(0.68 0.06 155 / 0.04), transparent 50%)',
            opacity: 0.4,
            mixBlendMode: 'screen',
            animation: 'dm-cta-radar-rotate-3 30s linear infinite',
            willChange: 'transform',
          }}
        />
        {/* Center convergence glow — static */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '40%',
            height: '40%',
            background:
              'radial-gradient(circle at center, oklch(0.75 0.15 75 / 0.1), transparent 70%)',
            opacity: 1,
          }}
        />
      </div>

      {/* Content */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          textAlign: 'center',
          maxWidth: 640,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'var(--dm-space-md)',
        }}
      >
        {/* Eyebrow */}
        <div
          ref={eyebrowRef}
          style={{
            fontFamily: 'var(--dm-font-display)',
            fontSize: 'var(--dm-text-xs)',
            color: 'var(--dm-accent-coral)',
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
            fontWeight: 600,
            opacity: 0,
          }}
        >
          Your Clients Are Waiting
        </div>

        {/* Headline */}
        <h2
          style={{
            fontFamily: 'var(--dm-font-display)',
            fontSize: 'var(--dm-text-3xl)',
            fontWeight: 800,
            lineHeight: 1.15,
            color: 'var(--dm-text-primary)',
          }}
        >
          {/* Line 1: "Stop hunting." */}
          <div ref={line1Ref} style={{ display: 'block' }}>
            <span
              className="dm-cta-word"
              style={{
                display: 'inline-block',
                clipPath: 'inset(0 100% 0 0)',
                willChange: 'clip-path',
              }}
            >
              Stop&nbsp;
            </span>
            <span
              className="dm-cta-word"
              style={{
                display: 'inline-block',
                clipPath: 'inset(0 100% 0 0)',
                willChange: 'clip-path',
              }}
            >
              hunting.
            </span>
          </div>

          {/* Line 2: "Start attracting." — gradient text */}
          <div ref={line2Ref} style={{ display: 'block' }}>
            <span
              className="dm-cta-word"
              style={{
                display: 'inline-block',
                clipPath: 'inset(0 100% 0 0)',
                willChange: 'clip-path',
                background: 'var(--dm-gradient-primary)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              Start&nbsp;
            </span>
            <span
              className="dm-cta-word"
              style={{
                display: 'inline-block',
                clipPath: 'inset(0 100% 0 0)',
                willChange: 'clip-path',
                background: 'var(--dm-gradient-primary)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              attracting.
            </span>
          </div>
        </h2>

        {/* Subheadline */}
        <p
          ref={subRef}
          style={{
            fontFamily: 'var(--dm-font-body)',
            fontSize: 'var(--dm-text-lg)',
            color: 'var(--dm-text-body)',
            lineHeight: 1.7,
            opacity: 0,
            maxWidth: '55ch',
          }}
        >
          Join the waitlist and see how ClientHunter Pro fills your pipeline on autopilot.
        </p>

        {/* CTA */}
        <div
          ref={ctaRef}
          style={{
            opacity: 0,
            marginTop: 'var(--dm-space-sm)',
          }}
        >
          <MagneticButton
            variant="filled"
            href="/waitlist"
            className="dm-final-cta-btn"
          >
            <span
              style={{
                padding: '0.375rem 0.5rem',
                fontSize: 'var(--dm-text-base)',
                fontWeight: 700,
              }}
            >
              Join Waitlist →
            </span>
          </MagneticButton>
        </div>

        {/* Trust line */}
        <p
          ref={trustRef}
          style={{
            fontFamily: 'var(--dm-font-body)',
            fontSize: 'var(--dm-text-sm)',
            color: 'var(--dm-text-muted)',
            opacity: 0,
            marginTop: 'var(--dm-space-xs)',
          }}
        >
          No credit card required. Setup in under 5 minutes.
        </p>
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
