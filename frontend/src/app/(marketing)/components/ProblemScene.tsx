'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * ProblemScene — "The Feast-or-Famine Cycle"
 *
 * ScrollTrigger pinned scene. As the user scrolls through ~3x viewport height:
 * 1. SVG feast-or-famine graph draws via stroke-dashoffset
 * 2. Peak/valley labels appear
 * 3. 5 copy lines reveal sequentially
 * 4. Final line triggers atmosphere shift (dark → warm)
 *
 * Skills applied:
 * - scroll-experience: GSAP ScrollTrigger pin + scrub
 * - fixing-motion-performance: compositor-only (transform/opacity), will-change
 * - antigravity-design-expert: spatial depth, parallax noise overlay
 * - design-spells: atmospheric color transition micro-interaction
 * - landing-page-generator: PAS copy framework (Problem → Agitate → Solution)
 */

const COPY_LINES = [
  { text: "You're incredible at what you do.", accent: false },
  { text: "But finding clients? That's a different skill entirely.", accent: false },
  { text: 'Cold emails go unanswered. Referrals are unpredictable.', accent: false },
  { text: "You didn't become a freelancer to become a salesperson.", accent: false },
  { text: 'What if the clients came to you?', accent: true },
];

// SVG path for the feast-or-famine graph — organic curves
const GRAPH_PATH =
  'M 40 200 C 80 200, 100 80, 140 70 C 180 60, 200 180, 240 190 C 280 200, 300 60, 340 50 C 380 40, 400 200, 440 210 C 480 220, 500 100, 540 80 C 580 60, 600 190, 640 200 C 680 210, 700 90, 740 70 C 780 50, 800 180, 840 200 C 880 220, 900 100, 940 80 C 960 70, 970 130, 980 160';

// Labels for peaks and valleys
const GRAPH_LABELS = [
  { x: 140, y: 50, text: 'Busy month', type: 'peak' as const },
  { x: 240, y: 215, text: 'Where are the clients?', type: 'valley' as const },
  { x: 340, y: 30, text: 'Referral came through', type: 'peak' as const },
  { x: 440, y: 235, text: 'Drought', type: 'valley' as const },
  { x: 540, y: 60, text: 'Busy again', type: 'peak' as const },
  { x: 740, y: 50, text: 'Lucky break', type: 'peak' as const },
  { x: 840, y: 225, text: 'Back to zero', type: 'valley' as const },
];

export function ProblemScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const graphPathRef = useRef<SVGPathElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const copyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const wrapper = wrapperRef.current;
    const graphPath = graphPathRef.current;
    if (!section || !wrapper || !graphPath) return;

    // Get the total length of the SVG path for stroke-dashoffset animation
    const pathLength = graphPath.getTotalLength();
    graphPath.style.strokeDasharray = `${pathLength}`;
    graphPath.style.strokeDashoffset = `${pathLength}`;

    const ctx = gsap.context(() => {
      // Master timeline — pinned, scrubbed across 3x viewport height
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=300%',
          pin: true,
          scrub: 1,
          anticipatePin: 1,
        },
      });

      // Phase 1 (0% - 25%): Draw the SVG graph
      tl.to(
        graphPath,
        {
          strokeDashoffset: 0,
          duration: 1,
          ease: 'none',
        },
        0,
      );

      // Phase 1.5 (10% - 30%): Show graph labels
      const labels = labelsRef.current?.querySelectorAll('.dm-graph-label-item');
      if (labels && labels.length > 0) {
        tl.fromTo(
          labels,
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.3,
            stagger: 0.05,
            ease: 'power2.out',
          },
          0.3,
        );
      }

      // Phase 2 (25% - 85%): Copy lines reveal one by one
      copyRefs.current.forEach((ref, i) => {
        if (!ref) return;
        const startTime = 0.8 + i * 0.5;

        if (i < COPY_LINES.length - 1) {
          // Normal lines — fade up
          tl.fromTo(
            ref,
            { opacity: 0, y: 40 },
            {
              opacity: 1,
              y: 0,
              duration: 0.4,
              ease: 'power2.out',
            },
            startTime,
          );
        } else {
          // Final line — accent reveal with color shift
          tl.fromTo(
            ref,
            { opacity: 0, y: 40, scale: 0.95 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.5,
              ease: 'power3.out',
            },
            startTime,
          );
        }
      });

      // Phase 3 (85% - 100%): Atmosphere transition — background brightens
      if (bgRef.current) {
        tl.to(
          bgRef.current,
          {
            opacity: 1,
            duration: 0.5,
            ease: 'power2.inOut',
          },
          3.0,
        );
      }
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="problem"
      className="dm-scene-dark"
      style={{
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Scene number indicator */}
      <div
        className="absolute top-8 left-8"
        style={{
          fontFamily: 'var(--dm-font-display)',
          fontSize: 'var(--dm-text-xs)',
          color: 'var(--dm-text-muted)',
          letterSpacing: '0.1em',
          opacity: 0.5,
          zIndex: 5,
        }}
      >
        02 / 07
      </div>

      {/* Content wrapper */}
      <div
        ref={wrapperRef}
        style={{
          position: 'relative',
          zIndex: 5,
          width: '100%',
          maxWidth: 'var(--dm-max-width)',
          padding: '0 1.5rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {/* Section heading */}
        <div
          style={{
            fontFamily: 'var(--dm-font-display)',
            fontSize: 'var(--dm-text-xs)',
            color: 'var(--dm-accent-coral)',
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            marginBottom: 'var(--dm-space-sm)',
          }}
        >
          The Problem
        </div>

        {/* SVG Feast-or-Famine Graph */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: 800,
            aspectRatio: '5 / 1.5',
            marginBottom: 'var(--dm-space-lg)',
          }}
        >
          <svg
            viewBox="0 0 1020 260"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{ width: '100%', height: '100%' }}
            aria-hidden="true"
          >
            {/* Horizontal baseline */}
            <line
              x1="30"
              y1="220"
              x2="990"
              y2="220"
              stroke="oklch(0.30 0.02 65)"
              strokeWidth="1"
              strokeDasharray="4 4"
            />

            {/* The animated path */}
            <path
              ref={graphPathRef}
              d={GRAPH_PATH}
              stroke="url(#graph-gradient)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              style={{ willChange: 'stroke-dashoffset' }}
            />

            {/* Gradient definition for the path */}
            <defs>
              <linearGradient id="graph-gradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="oklch(0.75 0.15 75 / 0.6)" />
                <stop offset="30%" stopColor="oklch(0.75 0.15 75 / 0.8)" />
                <stop offset="50%" stopColor="oklch(0.65 0.18 30 / 0.8)" />
                <stop offset="70%" stopColor="oklch(0.75 0.15 75 / 0.8)" />
                <stop offset="100%" stopColor="oklch(0.65 0.18 30 / 0.6)" />
              </linearGradient>
            </defs>
          </svg>

          {/* Graph labels */}
          <div
            ref={labelsRef}
            style={{
              position: 'absolute',
              inset: 0,
            }}
          >
            {GRAPH_LABELS.map((label, i) => (
              <div
                key={i}
                className={`dm-graph-label dm-graph-label-item dm-graph-label-${label.type}`}
                style={{
                  position: 'absolute',
                  left: `${(label.x / 1020) * 100}%`,
                  top: `${(label.y / 260) * 100}%`,
                  transform: 'translate(-50%, 0)',
                  whiteSpace: 'nowrap',
                  opacity: 0,
                }}
              >
                {label.text}
              </div>
            ))}
          </div>
        </div>

        {/* Copy lines */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 'var(--dm-space-sm)',
            maxWidth: 640,
            textAlign: 'center',
          }}
        >
          {COPY_LINES.map((line, i) => (
            <div
              key={i}
              ref={(el) => { copyRefs.current[i] = el; }}
              className="dm-copy-reveal"
              style={{
                fontFamily: line.accent
                  ? 'var(--dm-font-display)'
                  : 'var(--dm-font-body)',
                fontSize: line.accent
                  ? 'var(--dm-text-2xl)'
                  : 'var(--dm-text-lg)',
                fontWeight: line.accent ? 700 : 400,
                lineHeight: 1.6,
                color: line.accent
                  ? 'transparent'
                  : 'var(--dm-text-body)',
                ...(line.accent
                  ? {
                      background: 'var(--dm-gradient-primary)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                    }
                  : {}),
                opacity: 0,
              }}
            >
              {line.text}
            </div>
          ))}
        </div>
      </div>

      {/* Atmosphere transition overlay — fades in at end of scroll */}
      <div
        ref={bgRef}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, oklch(0.12 0.02 65 / 0) 0%, oklch(0.18 0.03 70 / 0.5) 60%, oklch(0.20 0.03 70 / 0.8) 100%)',
          opacity: 0,
          zIndex: 2,
          pointerEvents: 'none',
        }}
      />
    </section>
  );
}
