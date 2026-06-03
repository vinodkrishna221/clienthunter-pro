'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * HowItWorksScene — "Three Steps to Autopilot"
 *
 * Horizontal step progression on desktop, vertical on mobile.
 * SVG connecting line animates via ScrollTrigger scrub (stroke-dashoffset).
 * After step 3 reveals, a calendar notification card pops in with elastic ease.
 *
 * Phase 5 additions:
 * - prefers-reduced-motion guard
 * - will-change lifecycle management
 * - aria-hidden on decorative elements
 */

interface Step {
  number: string;
  title: string;
  description: string;
}

const STEPS: Step[] = [
  {
    number: '01',
    title: 'Tell us your niche',
    description:
      'Choose industry, target location, ideal client type. Our AI knows where to look.',
  },
  {
    number: '02',
    title: 'We find & qualify leads',
    description:
      'AI scrapes, scores, ranks by conversion probability. Only the best reach your dashboard.',
  },
  {
    number: '03',
    title: 'AI calls & books for you',
    description:
      'Voice agent makes calls, handles conversations, books appointments while you sleep.',
  },
];

export function HowItWorksScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const stepsContainerRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const lineVertRef = useRef<SVGPathElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    // Phase 5: prefers-reduced-motion check
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      // Show all content immediately
      if (headingRef.current) gsap.set(headingRef.current, { opacity: 1, y: 0, clearProps: 'all' });
      stepRefs.current.forEach((ref) => {
        if (ref) gsap.set(ref, { opacity: 1, y: 0, scale: 1, clearProps: 'all' });
      });
      if (notificationRef.current) gsap.set(notificationRef.current, { opacity: 1, y: 0, scale: 1, clearProps: 'all' });
      // Set connecting lines to fully drawn
      [lineRef.current, lineVertRef.current].forEach((path) => {
        if (path) {
          const pathLength = path.getTotalLength();
          path.style.strokeDasharray = `${pathLength}`;
          path.style.strokeDashoffset = '0';
        }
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

      // Setup connecting line stroke-dashoffset — horizontal (desktop)
      const linePath = lineRef.current;
      if (linePath) {
        const pathLength = linePath.getTotalLength();
        linePath.style.strokeDasharray = `${pathLength}`;
        linePath.style.strokeDashoffset = `${pathLength}`;

        gsap.to(linePath, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: stepsContainerRef.current,
            start: 'top 70%',
            end: 'bottom 50%',
            scrub: 1,
          },
        });
      }

      // Setup connecting line — vertical (mobile)
      const lineVertPath = lineVertRef.current;
      if (lineVertPath) {
        const pathLength = lineVertPath.getTotalLength();
        lineVertPath.style.strokeDasharray = `${pathLength}`;
        lineVertPath.style.strokeDashoffset = `${pathLength}`;

        gsap.to(lineVertPath, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: stepsContainerRef.current,
            start: 'top 70%',
            end: 'bottom 50%',
            scrub: 1,
          },
        });
      }

      // Step cards — staggered reveal
      stepRefs.current.forEach((ref, i) => {
        if (!ref) return;
        gsap.fromTo(
          ref,
          { y: 40, opacity: 0, scale: 0.95 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.6,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: ref,
              start: 'top 85%',
              toggleActions: 'play none none reverse',
            },
            delay: i * 0.15,
            onStart: () => { ref.style.willChange = 'transform, opacity'; },
            onComplete: () => { ref.style.willChange = 'auto'; },
          },
        );
      });

      // Calendar notification card — pops in after steps are visible
      if (notificationRef.current) {
        const notifEl = notificationRef.current;
        gsap.fromTo(
          notifEl,
          { y: 50, opacity: 0, scale: 0.85 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.8,
            ease: 'elastic.out(1, 0.5)',
            scrollTrigger: {
              trigger: notifEl,
              start: 'top 90%',
              toggleActions: 'play none none reverse',
            },
            onStart: () => { notifEl.style.willChange = 'transform, opacity'; },
            onComplete: () => { notifEl.style.willChange = 'auto'; },
          },
        );
      }
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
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
        04 / 07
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
              color: 'var(--dm-accent-amber)',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              marginBottom: 'var(--dm-space-sm)',
            }}
          >
            How It Works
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
            Three Steps to{' '}
            <span
              style={{
                background: 'var(--dm-gradient-primary)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              Autopilot
            </span>
          </h2>
        </div>

        {/* Steps container — horizontal on desktop, vertical on mobile */}
        <div
          ref={stepsContainerRef}
          style={{
            position: 'relative',
            width: '100%',
            marginBottom: 'var(--dm-space-xl)',
          }}
        >
          {/* Horizontal connecting line SVG (desktop only) */}
          <svg
            className="hidden md:block"
            style={{
              position: 'absolute',
              top: '50%',
              left: '10%',
              width: '80%',
              height: 4,
              transform: 'translateY(-50%)',
              zIndex: 0,
              overflow: 'visible',
            }}
            viewBox="0 0 800 4"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Background track */}
            <line
              x1="0"
              y1="2"
              x2="800"
              y2="2"
              stroke="oklch(0.25 0.02 65)"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
            {/* Animated line */}
            <path
              ref={lineRef}
              d="M 0 2 L 800 2"
              stroke="url(#hiw-line-gradient)"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
            <defs>
              <linearGradient id="hiw-line-gradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="oklch(0.75 0.15 75)" />
                <stop offset="50%" stopColor="oklch(0.68 0.06 155)" />
                <stop offset="100%" stopColor="oklch(0.65 0.18 30)" />
              </linearGradient>
            </defs>
          </svg>

          {/* Vertical connecting line SVG (mobile only) */}
          <svg
            className="block md:hidden"
            style={{
              position: 'absolute',
              left: '32px',
              top: '60px',
              width: 4,
              height: 'calc(100% - 120px)',
              zIndex: 0,
              overflow: 'visible',
            }}
            viewBox="0 0 4 400"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {/* Background track */}
            <line
              x1="2"
              y1="0"
              x2="2"
              y2="400"
              stroke="oklch(0.25 0.02 65)"
              strokeWidth="2"
              strokeDasharray="6 6"
            />
            {/* Animated line */}
            <path
              ref={lineVertRef}
              d="M 2 0 L 2 400"
              stroke="url(#hiw-line-gradient-v)"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
            <defs>
              <linearGradient id="hiw-line-gradient-v" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="oklch(0.75 0.15 75)" />
                <stop offset="50%" stopColor="oklch(0.68 0.06 155)" />
                <stop offset="100%" stopColor="oklch(0.65 0.18 30)" />
              </linearGradient>
            </defs>
          </svg>

          {/* Step cards */}
          <div
            className="flex flex-col md:flex-row"
            style={{
              gap: 'var(--dm-space-lg)',
              position: 'relative',
              zIndex: 1,
              justifyContent: 'center',
            }}
          >
            {STEPS.map((step, i) => (
              <div
                key={i}
                ref={(el) => { stepRefs.current[i] = el; }}
                style={{
                  flex: '1 1 280px',
                  maxWidth: 360,
                  position: 'relative',
                  opacity: 0,
                }}
              >
                {/* Large translucent step number */}
                <div
                  className="dm-step-number-bg"
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: '-20px',
                    left: '-10px',
                    fontSize: 'clamp(5rem, 10vw, 8rem)',
                    zIndex: 0,
                  }}
                >
                  {step.number}
                </div>

                {/* Card content */}
                <div
                  className="dm-card-glass"
                  style={{
                    padding: 'var(--dm-space-lg)',
                    position: 'relative',
                    zIndex: 1,
                    minHeight: 200,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--dm-space-sm)',
                  }}
                >
                  {/* Step number badge */}
                  <div
                    aria-hidden="true"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      background: 'var(--dm-gradient-primary)',
                      fontFamily: 'var(--dm-font-display)',
                      fontSize: 'var(--dm-text-sm)',
                      fontWeight: 700,
                      color: 'var(--dm-bg)',
                      flexShrink: 0,
                    }}
                  >
                    {step.number}
                  </div>

                  {/* Title */}
                  <h3
                    style={{
                      fontFamily: 'var(--dm-font-display)',
                      fontSize: 'var(--dm-text-xl)',
                      fontWeight: 700,
                      color: 'var(--dm-text-primary)',
                      lineHeight: 1.2,
                    }}
                  >
                    {step.title}
                  </h3>

                  {/* Description */}
                  <p
                    style={{
                      fontFamily: 'var(--dm-font-body)',
                      fontSize: 'var(--dm-text-base)',
                      color: 'var(--dm-text-body)',
                      lineHeight: 1.7,
                    }}
                  >
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Calendar notification card — pops in after steps */}
        <div
          ref={notificationRef}
          style={{
            position: 'relative',
            maxWidth: 400,
            width: '100%',
            opacity: 0,
          }}
        >
          {/* Glow behind card */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: -20,
              borderRadius: '2rem',
              background: 'radial-gradient(ellipse at center, oklch(0.75 0.15 75 / 0.15), transparent 70%)',
              animation: 'dm-notification-glow 3s ease-in-out infinite',
              zIndex: 0,
            }}
          />

          {/* Notification card */}
          <div
            className="dm-card-glass"
            style={{
              position: 'relative',
              zIndex: 1,
              padding: 'var(--dm-space-md)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--dm-space-sm)',
            }}
          >
            {/* Calendar icon */}
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '0.75rem',
                background: 'var(--dm-gradient-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="3"
                  y="4"
                  width="18"
                  height="18"
                  rx="2"
                  stroke="oklch(0.15 0.02 65)"
                  strokeWidth="2"
                />
                <line
                  x1="3"
                  y1="10"
                  x2="21"
                  y2="10"
                  stroke="oklch(0.15 0.02 65)"
                  strokeWidth="2"
                />
                <line
                  x1="8"
                  y1="2"
                  x2="8"
                  y2="6"
                  stroke="oklch(0.15 0.02 65)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <line
                  x1="16"
                  y1="2"
                  x2="16"
                  y2="6"
                  stroke="oklch(0.15 0.02 65)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                {/* Checkmark */}
                <path
                  d="M9 15L11 17L15 13"
                  stroke="oklch(0.15 0.02 65)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Notification content */}
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontFamily: 'var(--dm-font-display)',
                  fontSize: 'var(--dm-text-sm)',
                  fontWeight: 700,
                  color: 'var(--dm-text-primary)',
                  marginBottom: '0.25rem',
                }}
              >
                New appointment booked
              </div>
              <div
                style={{
                  fontFamily: 'var(--dm-font-body)',
                  fontSize: 'var(--dm-text-xs)',
                  color: 'var(--dm-text-muted)',
                }}
              >
                Tomorrow, 2:00 PM
              </div>
            </div>

            {/* Success badge */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.35rem 0.75rem',
                borderRadius: '9999px',
                background: 'oklch(0.68 0.06 155 / 0.15)',
                border: '1px solid oklch(0.68 0.06 155 / 0.3)',
                fontFamily: 'var(--dm-font-body)',
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--dm-accent-sage)',
                flexShrink: 0,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  display: 'inline-block',
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: 'var(--dm-accent-sage)',
                  boxShadow: '0 0 6px oklch(0.68 0.06 155 / 0.4)',
                }}
              />
              Confirmed
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
