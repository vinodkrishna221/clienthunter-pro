'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { RadarShader } from './RadarShader';
import { MagneticButton } from './MagneticButton';

gsap.registerPlugin(ScrollTrigger);

/**
 * HeroScene — Full Hero Content + GSAP Choreography
 *
 * Layer Stack (back → front):
 * 1. RadarShader canvas (z-0)
 * 2. Floating geometric shapes (z-1, parallax 0.5x)
 * 3. Content layer — headline, subheadline, CTAs (z-10)
 * 4. Foreground grain overlay (z-20, via .dm-noise)
 *
 * 7-step cinematic page load choreography.
 */

// ── Headline split into characters ──
const HEADLINE_LINE_1 = 'Your next client is already out there.';
const HEADLINE_LINE_2 = 'We bring them to you.';
const SUBHEADLINE =
  'AI-powered lead discovery, qualification, and voice outreach — running on autopilot while you focus on what you do best.';

function splitChars(text: string): { char: string; isSpace: boolean }[] {
  return text.split('').map((char) => ({
    char: char === ' ' ? '\u00A0' : char, // non-breaking space for layout
    isSpace: char === ' ',
  }));
}

export function HeroScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subheadlineRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const scrollIndicatorRef = useRef<HTMLDivElement>(null);
  const shapesRef = useRef<HTMLDivElement>(null);

  // ── Page load choreography ──
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Master timeline
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        delay: 0.2,
      });

      // Step 1: Custom cursor fade in (handled by cursor component opacity)
      tl.to('.dm-custom-cursor', {
        opacity: 1,
        duration: 0.3,
        ease: 'power2.out',
      });

      // Step 2: Nav slides down
      tl.fromTo(
        '.dm-landing header',
        { y: -80, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' },
        '-=0.1',
      );

      // Step 3: Radar shader canvas fades in
      tl.fromTo(
        '.dm-hero-shader',
        { opacity: 0 },
        { opacity: 1, duration: 0.8, ease: 'power2.inOut' },
        '-=0.3',
      );

      // Step 4: Headline characters clip-path reveal
      const chars = headlineRef.current?.querySelectorAll('.dm-hero-char');
      if (chars && chars.length > 0) {
        tl.fromTo(
          chars,
          { clipPath: 'inset(0 100% 0 0)' },
          {
            clipPath: 'inset(0 0% 0 0)',
            duration: 0.6,
            stagger: 0.03,
            ease: 'power3.inOut',
          },
          '-=0.2',
        );
      }

      // Step 5: Subheadline fades up
      tl.fromTo(
        subheadlineRef.current,
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' },
        '-=0.3',
      );

      // Step 6: CTA buttons scale in
      const buttons = ctaRef.current?.querySelectorAll('.dm-magnetic-btn');
      if (buttons && buttons.length > 0) {
        tl.fromTo(
          buttons,
          { scale: 0.8, opacity: 0 },
          {
            scale: 1,
            opacity: 1,
            duration: 0.5,
            stagger: 0.15,
            ease: 'elastic.out(1, 0.5)',
          },
          '-=0.2',
        );
      }

      // Step 7: Scroll indicator appears
      tl.fromTo(
        scrollIndicatorRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.4, ease: 'power2.out' },
        '-=0.1',
      );

      // Floating shapes parallax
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

  const line1Chars = splitChars(HEADLINE_LINE_1);
  const line2Chars = splitChars(HEADLINE_LINE_2);

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="dm-noise"
      style={{
        position: 'relative',
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Layer 1: Radar shader canvas */}
      <RadarShader className="dm-hero-shader" />

      {/* Layer 2: Floating ambient geometric shapes */}
      <div
        ref={shapesRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        {/* Diamond */}
        <div
          style={{
            position: 'absolute',
            top: '15%',
            left: '10%',
            width: 60,
            height: 60,
            border: '1px solid oklch(0.75 0.15 75 / 0.08)',
            transform: 'rotate(45deg)',
            animation: 'dm-float 8s ease-in-out infinite',
          }}
        />
        {/* Circle */}
        <div
          style={{
            position: 'absolute',
            top: '25%',
            right: '15%',
            width: 40,
            height: 40,
            borderRadius: '50%',
            border: '1px solid oklch(0.65 0.18 30 / 0.06)',
            animation: 'dm-float 10s ease-in-out infinite 2s',
          }}
        />
        {/* Line */}
        <div
          style={{
            position: 'absolute',
            bottom: '30%',
            left: '20%',
            width: 100,
            height: 1,
            background: 'linear-gradient(90deg, transparent, oklch(0.68 0.06 155 / 0.1), transparent)',
            animation: 'dm-float 12s ease-in-out infinite 1s',
          }}
        />
        {/* Small dot cluster */}
        <div
          style={{
            position: 'absolute',
            top: '60%',
            right: '10%',
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: 'oklch(0.75 0.15 75 / 0.15)',
            boxShadow: '0 0 12px oklch(0.75 0.15 75 / 0.1)',
            animation: 'dm-pulse-soft 3s ease-in-out infinite',
          }}
        />
        {/* Triangle outline */}
        <div
          style={{
            position: 'absolute',
            bottom: '20%',
            right: '25%',
            width: 0,
            height: 0,
            borderLeft: '20px solid transparent',
            borderRight: '20px solid transparent',
            borderBottom: '34px solid oklch(0.65 0.18 30 / 0.05)',
            animation: 'dm-float 9s ease-in-out infinite 3s',
          }}
        />
      </div>

      {/* Layer 3: Content */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          textAlign: 'center',
          maxWidth: 900,
          padding: '0 1.5rem',
        }}
      >
        {/* Headline */}
        <h1
          ref={headlineRef}
          style={{
            fontFamily: 'var(--dm-font-display)',
            fontSize: 'var(--dm-text-hero)',
            fontWeight: 800,
            lineHeight: 1.05,
            color: 'var(--dm-text-primary)',
            letterSpacing: '-0.03em',
            marginBottom: 'var(--dm-space-md)',
          }}
        >
          {/* Line 1 */}
          <span style={{ display: 'block' }}>
            {line1Chars.map((item, i) => (
              <span
                key={`l1-${i}`}
                className="dm-hero-char"
                style={{
                  display: 'inline-block',
                  clipPath: 'inset(0 100% 0 0)',
                  willChange: 'clip-path',
                }}
              >
                {item.char}
              </span>
            ))}
          </span>
          {/* Line 2 — gradient text */}
          <span className="dm-gradient-text" style={{ display: 'block' }}>
            {line2Chars.map((item, i) => (
              <span
                key={`l2-${i}`}
                className="dm-hero-char"
                style={{
                  display: 'inline-block',
                  clipPath: 'inset(0 100% 0 0)',
                  willChange: 'clip-path',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  background: 'var(--dm-gradient-primary)',
                }}
              >
                {item.char}
              </span>
            ))}
          </span>
        </h1>

        {/* Subheadline */}
        <p
          ref={subheadlineRef}
          style={{
            fontFamily: 'var(--dm-font-body)',
            fontSize: 'var(--dm-text-lg)',
            color: 'var(--dm-text-body)',
            lineHeight: 1.7,
            maxWidth: 640,
            margin: '0 auto',
            marginBottom: 'var(--dm-space-lg)',
            opacity: 0, // hidden initially, GSAP reveals
          }}
        >
          {SUBHEADLINE}
        </p>

        {/* CTA Buttons */}
        <div
          ref={ctaRef}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1rem',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <MagneticButton
            variant="filled"
            href="#book-demo"
            id="hero-cta-primary"
          >
            Book a Demo →
          </MagneticButton>
          <MagneticButton
            variant="outlined"
            href="#how-it-works"
            id="hero-cta-secondary"
          >
            See How It Works ↓
          </MagneticButton>
        </div>
      </div>

      {/* Scroll indicator */}
      <div
        ref={scrollIndicatorRef}
        style={{
          position: 'absolute',
          bottom: 'var(--dm-space-lg)',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.5rem',
          opacity: 0, // hidden initially, GSAP reveals
        }}
      >
        <span
          style={{
            fontFamily: 'var(--dm-font-body)',
            fontSize: 'var(--dm-text-xs)',
            color: 'var(--dm-text-muted)',
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
          }}
        >
          Scroll
        </span>
        {/* Animated chevron */}
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          style={{
            animation: 'dm-chevron-pulse 2s ease-in-out infinite',
          }}
        >
          <path
            d="M4 7L10 13L16 7"
            stroke="var(--dm-accent-amber)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </section>
  );
}
