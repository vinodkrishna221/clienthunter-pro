'use client';

import { useEffect, useRef, useCallback } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * SolutionScene — "Meet ClientHunter Pro"
 *
 * 3 feature cards with staggered parallax (1x, 0.95x, 0.9x scroll speeds).
 * Each card has a glassmorphic background, CSS SVG icon animation, and
 * mouse-driven 3D tilt hover effect.
 *
 * Phase 5 additions:
 * - prefers-reduced-motion guard
 * - ScrollTrigger.matchMedia for parallax (desktop only)
 * - pointer:fine guard for 3D tilt
 * - will-change lifecycle management
 */

interface Feature {
  icon: 'radar' | 'voice' | 'pipeline';
  headline: string;
  description: string;
  scrollSpeed: number;
}

const FEATURES: Feature[] = [
  {
    icon: 'radar',
    headline: 'Find clients in any city, any niche',
    description:
      'Our AI scans thousands of directories, social platforms, and business databases to discover leads that match your ideal client profile — automatically.',
    scrollSpeed: 1,
  },
  {
    icon: 'voice',
    headline: 'An AI agent that speaks for you',
    description:
      'Natural-sounding AI voice calls that introduce your services, answer questions, and book appointments — while you focus on the work you love.',
    scrollSpeed: 0.95,
  },
  {
    icon: 'pipeline',
    headline: 'From stranger to client, tracked end-to-end',
    description:
      'Every lead flows through an intelligent pipeline that scores, prioritizes, and moves prospects from discovery to booked meeting — zero manual work.',
    scrollSpeed: 0.9,
  },
];

// ── Icon Components ──

function RadarIcon() {
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full" aria-hidden="true">
      {/* Outer ring */}
      <circle cx="32" cy="32" r="28" stroke="var(--dm-accent-amber)" strokeOpacity={0.2} strokeWidth="1.5" />
      <circle cx="32" cy="32" r="20" stroke="var(--dm-accent-amber)" strokeOpacity={0.15} strokeWidth="1" />
      <circle cx="32" cy="32" r="12" stroke="var(--dm-accent-amber)" strokeOpacity={0.1} strokeWidth="1" />
      {/* Sweep beam */}
      <line
        x1="32"
        y1="32"
        x2="32"
        y2="4"
        stroke="var(--dm-accent-amber)"
        strokeOpacity={0.6}
        strokeWidth="2"
        strokeLinecap="round"
        style={{
          transformOrigin: '32px 32px',
          animation: 'dm-radar-icon-rotate 4s linear infinite',
        }}
      />
      {/* Center dot */}
      <circle cx="32" cy="32" r="3" fill="var(--dm-accent-amber)" />
      {/* Pulse rings */}
      <circle
        cx="32"
        cy="32"
        r="8"
        stroke="var(--dm-accent-amber)"
        strokeOpacity={0.3}
        strokeWidth="1.5"
        fill="none"
        style={{ animation: 'dm-radar-icon-pulse 2s ease-in-out infinite' }}
      />
      {/* Discovered dots */}
      <circle cx="22" cy="16" r="2" fill="var(--dm-accent-amber)" fillOpacity={0.6} />
      <circle cx="48" cy="24" r="2" fill="var(--dm-accent-coral)" fillOpacity={0.5} />
      <circle cx="42" cy="46" r="2" fill="var(--dm-accent-sage)" fillOpacity={0.5} />
    </svg>
  );
}

function VoiceIcon() {
  const BAR_HEIGHTS = [0.3, 0.6, 1, 0.7, 0.4, 0.8, 0.5, 0.9, 0.6, 0.3];
  const BAR_WIDTH = 3;
  const GAP = 2.5;
  const totalWidth = BAR_HEIGHTS.length * (BAR_WIDTH + GAP) - GAP;
  const offsetX = (64 - totalWidth) / 2;

  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full" aria-hidden="true">
      {BAR_HEIGHTS.map((h, i) => (
        <rect
          key={i}
          x={offsetX + i * (BAR_WIDTH + GAP)}
          y={32 - (h * 20)}
          width={BAR_WIDTH}
          height={h * 40}
          rx="1.5"
          fill={i % 2 === 0 ? 'var(--dm-accent-coral)' : 'var(--dm-accent-amber)'}
          fillOpacity={0.7}
          style={{
            transformOrigin: `${offsetX + i * (BAR_WIDTH + GAP) + BAR_WIDTH / 2}px 32px`,
            animation: `dm-waveform-bar ${1 + i * 0.15}s ease-in-out ${i * 0.1}s infinite`,
          }}
        />
      ))}
    </svg>
  );
}

function PipelineIcon() {
  const STAGES = [
    { cx: 12, color: 'var(--dm-accent-amber)', opacity: 0.6 },
    { cx: 26, color: 'var(--dm-accent-amber)', opacity: 0.7 },
    { cx: 40, color: 'var(--dm-accent-sage)', opacity: 0.7 },
    { cx: 54, color: 'var(--dm-accent-coral)', opacity: 0.7 },
  ];

  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full" aria-hidden="true">
      {/* Pipeline line */}
      <line x1="12" y1="32" x2="54" y2="32" stroke="var(--dm-border)" strokeWidth="2" strokeLinecap="round" />
      {/* Stage dots */}
      {STAGES.map((stage, i) => (
        <g key={i}>
          <circle cx={stage.cx} cy="32" r="5" fill={stage.color} fillOpacity={stage.opacity} />
          <circle
            cx={stage.cx}
            cy="32"
            r="8"
            stroke={stage.color}
            strokeOpacity={stage.opacity * 0.3}
            strokeWidth="1"
            fill="none"
          />
        </g>
      ))}
      {/* Flowing dot */}
      <circle
        cx="0"
        cy="32"
        r="3"
        fill="var(--dm-accent-amber)"
        style={{
          animation: 'dm-pipeline-dot 3s ease-in-out infinite',
          transformOrigin: '32px 32px',
        }}
      >
        <animateMotion dur="3s" repeatCount="indefinite" path="M 12 0 L 54 0" />
      </circle>
    </svg>
  );
}

const ICON_MAP = {
  radar: RadarIcon,
  voice: VoiceIcon,
  pipeline: PipelineIcon,
};

// ── Feature Card ──

function FeatureCard({ feature, index }: { feature: Feature; index: number }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  // Phase 5: Only enable 3D tilt on pointer:fine (non-touch) devices
  const isPointerFine = useRef(false);
  useEffect(() => {
    isPointerFine.current = window.matchMedia('(pointer: fine)').matches;
  }, []);

  // 3D tilt on mouse move — guarded by pointer:fine check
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

  const IconComponent = ICON_MAP[feature.icon];

  return (
    <div
      style={{
        perspective: '1000px',
        flex: '1 1 320px',
        maxWidth: 400,
      }}
    >
      <div
        ref={cardRef}
        className={`dm-card-glass dm-feature-card-${index}`}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          padding: 'var(--dm-space-lg)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--dm-space-md)',
          willChange: 'transform',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Mouse-following glow */}
        <div
          ref={glowRef}
          aria-hidden="true"
          style={{
            position: 'absolute',
            width: 200,
            height: 200,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255, 229, 102, 0.12), transparent 70%)',
            transform: 'translate(-50%, -50%)',
            opacity: 0,
            transition: 'opacity 0.3s ease',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />

        {/* Icon */}
        <div
          style={{
            width: 64,
            height: 64,
            position: 'relative',
            zIndex: 1,
          }}
        >
          <IconComponent />
        </div>

        {/* Headline */}
        <h3
          style={{
            fontFamily: 'var(--dm-font-display)',
            fontSize: 'var(--dm-text-xl)',
            fontWeight: 700,
            color: 'var(--dm-text-primary)',
            lineHeight: 1.2,
            position: 'relative',
            zIndex: 1,
          }}
        >
          {feature.headline}
        </h3>

        {/* Description */}
        <p
          style={{
            fontFamily: 'var(--dm-font-body)',
            fontSize: 'var(--dm-text-base)',
            color: 'var(--dm-text-body)',
            lineHeight: 1.7,
            position: 'relative',
            zIndex: 1,
          }}
        >
          {feature.description}
        </p>
      </div>
    </div>
  );
}

// ── Main Scene ──

export function SolutionScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    // Phase 5: prefers-reduced-motion check
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      // Show all content immediately
      if (headingRef.current) gsap.set(headingRef.current, { opacity: 1, y: 0, clearProps: 'all' });
      section.querySelectorAll<HTMLElement>('.dm-card-glass').forEach((card) => {
        gsap.set(card, { opacity: 1, y: 0, scale: 1, clearProps: 'all' });
      });
      return;
    }

    const ctx = gsap.context(() => {
      // Heading reveal
      if (headingRef.current) {
        const headingEl = headingRef.current;
        gsap.fromTo(
          headingEl,
          { y: 50, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: headingEl,
              start: 'top 85%',
              toggleActions: 'play none none reverse',
            },
            onStart: () => { headingEl.style.willChange = 'transform, opacity'; },
            onComplete: () => { headingEl.style.willChange = 'auto'; },
          },
        );
      }

      // Feature cards — staggered reveals
      FEATURES.forEach((_, i) => {
        const card = section.querySelector<HTMLElement>(`.dm-feature-card-${i}`);
        if (!card) return;

        // Scroll-triggered reveal
        gsap.fromTo(
          card,
          { y: 60, opacity: 0, scale: 0.95 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 88%',
              toggleActions: 'play none none reverse',
            },
            delay: i * 0.15,
            onStart: () => { card.style.willChange = 'transform, opacity'; },
            onComplete: () => { card.style.willChange = 'auto'; },
          },
        );
      });

      // Phase 5: Parallax — desktop only via matchMedia
      ScrollTrigger.matchMedia({
        '(min-width: 768px)': () => {
          FEATURES.forEach((feature, i) => {
            const card = section.querySelector(`.dm-feature-card-${i}`);
            if (!card) return;

            gsap.to(card, {
              yPercent: (1 - feature.scrollSpeed) * -50,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            });
          });
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="features"
      className="dm-atmosphere-transition"
      style={{
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--dm-space-2xl) 1.5rem',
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
        03 / 07
      </div>

      {/* Content */}
      <div
        style={{
          maxWidth: 'var(--dm-max-width)',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {/* Section heading */}
        <div
          ref={headingRef}
          style={{
            textAlign: 'center',
            marginBottom: 'var(--dm-space-xl)',
            opacity: 0,
          }}
        >
          <div
            style={{
              fontFamily: 'var(--dm-font-display)',
              fontSize: 'var(--dm-text-xs)',
              color: 'var(--dm-accent-sage)',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              marginBottom: 'var(--dm-space-sm)',
            }}
          >
            The Solution
          </div>
          <h2
            style={{
              fontFamily: 'var(--dm-font-display)',
              fontSize: 'var(--dm-text-3xl)',
              fontWeight: 800,
              lineHeight: 1.1,
              color: 'var(--dm-text-primary)',
            }}
          >
            Meet{' '}
            <span
              className="dm-gradient-text"
              style={{
                background: 'var(--dm-gradient-primary)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              ClientHunter Pro
            </span>
          </h2>
        </div>

        {/* Feature cards */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--dm-space-md)',
            justifyContent: 'center',
            width: '100%',
          }}
        >
          {FEATURES.map((feature, i) => (
            <FeatureCard key={i} feature={feature} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
