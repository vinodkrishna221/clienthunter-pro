'use client';

import { useEffect, useRef, useCallback } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MagneticButton } from './MagneticButton';

gsap.registerPlugin(ScrollTrigger);

/**
 * PricingScene — Scene 6: Pricing Tease
 *
 * Pure intrigue. No price. No features. Maximum curiosity.
 * Single glassmorphic card with animated border glow,
 * mouse-driven 3D tilt, and mouse-following radial glow.
 *
 * Skills applied:
 * - antigravity-design-expert: glassmorphism, 3D tilt, floating effect
 * - frontend-design: premium $100M-grade interface, spatial mastery
 * - magic-animator: purposeful badge pulse, border glow cycling
 * - copywriting: intrigue-driven conversion copy, clear CTA
 * - fixing-motion-performance: CSS keyframes for glow (not GSAP RAF),
 *   compositor-only properties for tilt
 */

export function PricingScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  // Phase 5: Only enable 3D tilt on pointer:fine (non-touch) devices
  const isPointerFine = useRef(false);
  useEffect(() => {
    isPointerFine.current = window.matchMedia('(pointer: fine)').matches;
  }, []);

  // Mouse-driven 3D tilt — same pattern as SolutionScene feature cards
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!isPointerFine.current) return;
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;

    gsap.to(card, {
      rotateY: x * 8,
      rotateX: -y * 8,
      duration: 0.3,
      ease: 'power2.out',
    });

    // Move glow to follow mouse
    if (glowRef.current) {
      glowRef.current.style.left = `${e.clientX - rect.left}px`;
      glowRef.current.style.top = `${e.clientY - rect.top}px`;
      glowRef.current.style.opacity = '1';
    }
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (!isPointerFine.current) return;
    const card = cardRef.current;
    if (!card) return;
    gsap.to(card, {
      rotateY: 0,
      rotateX: 0,
      duration: 0.5,
      ease: 'elastic.out(1, 0.5)',
    });
    if (glowRef.current) {
      glowRef.current.style.opacity = '0';
    }
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      if (prefersReducedMotion) {
        if (cardRef.current) {
          cardRef.current.style.opacity = '1';
          cardRef.current.style.transform = 'none';
        }
        return;
      }

      if (cardRef.current) {
        const cardEl = cardRef.current;
        gsap.fromTo(
          cardEl,
          { scale: 0.9, opacity: 0 },
          {
            scale: 1,
            opacity: 1,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: cardEl,
              start: 'top 80%',
              toggleActions: 'play none none reverse',
            },
            onStart: () => { cardEl.style.willChange = 'transform, opacity'; },
            onComplete: () => { cardEl.style.willChange = 'auto'; },
          },
        );
      }
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="pricing"
      style={{
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--dm-space-2xl) 1.5rem',
        background: 'var(--dm-bg)',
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
        06 / 07
      </div>

      {/* Card wrapper with perspective */}
      <div
        style={{
          perspective: '1000px',
          width: '100%',
          maxWidth: 480,
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <div
          ref={cardRef}
          className="dm-pricing-card"
          style={{
            background: 'oklch(0.18 0.02 65 / 0.5)',
            backdropFilter: 'blur(20px) saturate(1.2)',
            WebkitBackdropFilter: 'blur(20px) saturate(1.2)',
            borderRadius: '1.5rem',
            padding: 'var(--dm-space-xl)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 'var(--dm-space-md)',
            position: 'relative',
            overflow: 'hidden',
            willChange: 'transform, opacity',
            opacity: 0,
            /* Animated border glow via box-shadow */
            animation: 'dm-pricing-border-glow 4s ease-in-out infinite',
            border: '1px solid oklch(0.30 0.02 65 / 0.4)',
          }}
        >
          {/* Mouse-following radial glow */}
          <div
            ref={glowRef}
            aria-hidden="true"
            style={{
              position: 'absolute',
              width: 250,
              height: 250,
              borderRadius: '50%',
              background: 'radial-gradient(circle, oklch(0.75 0.15 75 / 0.12), transparent 70%)',
              transform: 'translate(-50%, -50%)',
              opacity: 0,
              transition: 'opacity 0.3s ease',
              pointerEvents: 'none',
              zIndex: 0,
            }}
          />

          {/* Badge: Coming Soon */}
          <span
            style={{
              display: 'inline-block',
              padding: '4px 16px',
              borderRadius: '999px',
              background: 'oklch(0.68 0.06 155 / 0.12)',
              color: 'var(--dm-accent-sage)',
              fontFamily: 'var(--dm-font-body)',
              fontSize: 'var(--dm-text-xs)',
              fontWeight: 600,
              letterSpacing: '0.08em',
              animation: 'dm-pricing-badge-pulse 2s ease-in-out infinite',
              position: 'relative',
              zIndex: 1,
            }}
          >
            Coming Soon
          </span>

          {/* Eyebrow */}
          <div
            style={{
              fontFamily: 'var(--dm-font-display)',
              fontSize: 'var(--dm-text-xs)',
              color: 'var(--dm-text-muted)',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              position: 'relative',
              zIndex: 1,
            }}
          >
            Pricing
          </div>

          {/* Headline */}
          <h2
            style={{
              fontFamily: 'var(--dm-font-display)',
              fontSize: 'var(--dm-text-3xl)',
              fontWeight: 800,
              lineHeight: 1.15,
              color: 'var(--dm-text-primary)',
              position: 'relative',
              zIndex: 1,
            }}
          >
            Early access pricing.
            <br />
            <span
              style={{
                background: 'var(--dm-gradient-primary)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              Invite only.
            </span>
          </h2>

          {/* Body text */}
          <p
            style={{
              fontFamily: 'var(--dm-font-body)',
              fontSize: 'var(--dm-text-base)',
              color: 'var(--dm-text-body)',
              lineHeight: 1.7,
              maxWidth: '38ch',
              position: 'relative',
              zIndex: 1,
            }}
          >
            Book a demo to see our plans. We&apos;ll walk you through everything in 15 minutes.
          </p>

          {/* CTA */}
          <div style={{ position: 'relative', zIndex: 1, marginTop: 'var(--dm-space-sm)' }}>
            <MagneticButton variant="filled" href="#book-demo">
              Get Early Access →
            </MagneticButton>
          </div>
        </div>
      </div>
    </section>
  );
}
