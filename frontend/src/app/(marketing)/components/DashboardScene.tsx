'use client';

import { useEffect, useRef, useCallback } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * DashboardScene — Scene 5: Dashboard Preview
 *
 * Stylized, animated dashboard mockup (not a screenshot) with:
 * - 3D tilt frame with CSS perspective
 * - Fake browser chrome + two-column layout
 * - 4 floating stat cards with counter animations
 * - SVG circular progress ring for Lead Quality Score
 *
 * Skills applied:
 * - antigravity-design-expert: glassmorphism, 3D perspective, floating cards
 * - scroll-experience: scroll-triggered reveals, parallax stat cards
 * - magic-animator: purposeful counter + celebration micro-animations
 * - fixing-motion-performance: compositor-only (transform, opacity), will-change managed
 * - copywriting: clear stat labels with outcome-focused language
 */

interface StatCard {
  icon: string;
  label: string;
  value: number;
  suffix?: string;
  duration: number;
  ease: string;
  celebrate?: boolean;
  isRing?: boolean;
}

const STATS: StatCard[] = [
  {
    icon: '🎯',
    label: 'Leads Found This Week',
    value: 147,
    duration: 1.5,
    ease: 'power2.out',
  },
  {
    icon: '📞',
    label: 'Calls Made Today',
    value: 23,
    duration: 1,
    ease: 'power2.out',
  },
  {
    icon: '📅',
    label: 'Appointments Booked',
    value: 8,
    duration: 0.8,
    ease: 'power2.out',
    celebrate: true,
  },
  {
    icon: '⚡',
    label: 'Lead Quality Score',
    value: 89,
    suffix: '%',
    duration: 1.2,
    ease: 'power2.out',
    isRing: true,
  },
];

// ── SVG Circular Progress Ring ──

function ProgressRing({ progress, animated }: { progress: number; animated: boolean }) {
  const ringRef = useRef<SVGCircleElement>(null);
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  useEffect(() => {
    if (!ringRef.current || !animated) return;
    const ring = ringRef.current;
    ring.style.strokeDasharray = `${circumference}`;
    ring.style.strokeDashoffset = `${circumference}`;

    gsap.to(ring, {
      strokeDashoffset: offset,
      duration: 1.2,
      ease: 'power2.out',
      delay: 0.2,
    });
  }, [animated, circumference, offset]);

  return (
    <svg width="72" height="72" viewBox="0 0 72 72" style={{ transform: 'rotate(-90deg)' }}>
      {/* Background ring */}
      <circle
        cx="36"
        cy="36"
        r={radius}
        fill="none"
        stroke="oklch(0.25 0.02 65)"
        strokeWidth="4"
      />
      {/* Progress ring */}
      <circle
        ref={ringRef}
        cx="36"
        cy="36"
        r={radius}
        fill="none"
        stroke="url(#dm-ring-gradient)"
        strokeWidth="4"
        strokeLinecap="round"
        style={{
          strokeDasharray: circumference,
          strokeDashoffset: animated ? undefined : circumference,
          willChange: 'stroke-dashoffset',
        }}
      />
      <defs>
        <linearGradient id="dm-ring-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="oklch(0.75 0.15 75)" />
          <stop offset="100%" stopColor="oklch(0.65 0.18 30)" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// ── Stat Card Component ──

function StatCardComponent({
  stat,
  index,
  animated,
}: {
  stat: StatCard;
  index: number;
  animated: boolean;
}) {
  const valueRef = useRef<HTMLSpanElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (!animated || hasAnimated.current || !valueRef.current) return;
    hasAnimated.current = true;

    const target = { val: 0 };
    gsap.to(target, {
      val: stat.value,
      duration: stat.duration,
      ease: stat.ease,
      onUpdate: () => {
        if (valueRef.current) {
          valueRef.current.textContent = `${Math.round(target.val)}${stat.suffix || ''}`;
        }
      },
      onComplete: () => {
        // Celebration bounce for Appointments Booked
        if (stat.celebrate && valueRef.current) {
          gsap.fromTo(
            valueRef.current,
            { scale: 1 },
            {
              scale: 1.2,
              duration: 0.6,
              ease: 'elastic.out(1, 0.4)',
              yoyo: true,
              repeat: 0,
              onComplete: () => {
                gsap.to(valueRef.current, {
                  scale: 1,
                  duration: 0.4,
                  ease: 'elastic.out(1, 0.4)',
                });
              },
            },
          );
        }
      },
    });
  }, [animated, stat]);

  return (
    <div
      ref={cardRef}
      className={`dm-card-glass dm-stat-card-${index}`}
      style={{
        padding: 'var(--dm-space-md)',
        display: 'flex',
        flexDirection: stat.isRing ? 'row' : 'column',
        alignItems: stat.isRing ? 'center' : 'flex-start',
        gap: 'var(--dm-space-sm)',
        minWidth: 180,
        flex: '1 1 180px',
        maxWidth: 260,
        opacity: 0,
        willChange: 'transform, opacity',
      }}
    >
      {stat.isRing ? (
        <>
          <ProgressRing progress={stat.value} animated={animated} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span
              ref={valueRef}
              style={{
                fontFamily: 'var(--dm-font-display)',
                fontSize: 'var(--dm-text-2xl)',
                fontWeight: 800,
                color: 'var(--dm-text-primary)',
                display: 'inline-block',
                willChange: 'transform',
              }}
            >
              0%
            </span>
            <span
              style={{
                fontFamily: 'var(--dm-font-body)',
                fontSize: 'var(--dm-text-xs)',
                color: 'var(--dm-text-muted)',
              }}
            >
              {stat.label}
            </span>
          </div>
        </>
      ) : (
        <>
          <span style={{ fontSize: '1.5rem' }} aria-hidden="true">
            {stat.icon}
          </span>
          <span
            ref={valueRef}
            style={{
              fontFamily: 'var(--dm-font-display)',
              fontSize: 'var(--dm-text-2xl)',
              fontWeight: 800,
              color: 'var(--dm-text-primary)',
              display: 'inline-block',
              willChange: 'transform',
            }}
          >
            0
          </span>
          <span
            style={{
              fontFamily: 'var(--dm-font-body)',
              fontSize: 'var(--dm-text-xs)',
              color: 'var(--dm-text-muted)',
            }}
          >
            {stat.label}
          </span>
        </>
      )}
    </div>
  );
}

// ── Dashboard Mockup ──

function DashboardMockup() {
  // Sidebar nav items
  const navItems = ['Dashboard', 'Leads', 'Calls', 'Pipeline', 'Settings'];

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 900,
        borderRadius: '1rem',
        overflow: 'hidden',
        border: '1px solid oklch(0.30 0.02 65 / 0.4)',
        background: 'oklch(0.14 0.02 65)',
      }}
    >
      {/* Browser chrome bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '12px 16px',
          background: 'oklch(0.18 0.02 65 / 0.8)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid oklch(0.25 0.02 65 / 0.5)',
        }}
      >
        {/* Traffic light dots */}
        <div style={{ display: 'flex', gap: 6 }}>
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: 'oklch(0.65 0.18 30 / 0.8)',
            }}
          />
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: 'oklch(0.75 0.15 75 / 0.8)',
            }}
          />
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: 'oklch(0.68 0.06 155 / 0.8)',
            }}
          />
        </div>
        {/* Address bar */}
        <div
          style={{
            flex: 1,
            marginLeft: 12,
            padding: '5px 16px',
            borderRadius: 8,
            background: 'oklch(0.12 0.02 65 / 0.6)',
            border: '1px solid oklch(0.25 0.02 65 / 0.3)',
            fontFamily: 'var(--dm-font-body)',
            fontSize: '11px',
            color: 'var(--dm-text-muted)',
            letterSpacing: '0.02em',
          }}
        >
          app.clienthunterpro.com/dashboard
        </div>
      </div>

      {/* Two-column layout */}
      <div style={{ display: 'flex', minHeight: 280 }}>
        {/* Sidebar */}
        <div
          style={{
            width: 180,
            padding: '16px 12px',
            borderRight: '1px solid oklch(0.25 0.02 65 / 0.3)',
            background: 'oklch(0.16 0.02 65 / 0.5)',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          {/* Logo placeholder */}
          <div
            style={{
              fontFamily: 'var(--dm-font-display)',
              fontSize: '13px',
              fontWeight: 700,
              color: 'var(--dm-accent-amber)',
              marginBottom: 16,
              padding: '0 8px',
            }}
          >
            CH Pro
          </div>
          {navItems.map((item, i) => (
            <div
              key={item}
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                fontFamily: 'var(--dm-font-body)',
                fontSize: '12px',
                color: i === 0 ? 'var(--dm-text-primary)' : 'var(--dm-text-muted)',
                background: i === 0 ? 'oklch(0.75 0.15 75 / 0.1)' : 'transparent',
                cursor: 'default',
              }}
            >
              {item}
            </div>
          ))}
        </div>

        {/* Main content area */}
        <div style={{ flex: 1, padding: 20 }}>
          {/* Greeting */}
          <div
            style={{
              fontFamily: 'var(--dm-font-display)',
              fontSize: '16px',
              fontWeight: 700,
              color: 'var(--dm-text-primary)',
              marginBottom: 4,
            }}
          >
            Good morning, Alex
          </div>
          <div
            style={{
              fontFamily: 'var(--dm-font-body)',
              fontSize: '12px',
              color: 'var(--dm-text-muted)',
              marginBottom: 20,
            }}
          >
            Your pipeline is looking strong today.
          </div>

          {/* Mini chart area */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
            {/* Chart placeholder 1 */}
            <div
              style={{
                flex: 2,
                height: 120,
                borderRadius: 12,
                background: 'oklch(0.18 0.02 65 / 0.6)',
                border: '1px solid oklch(0.25 0.02 65 / 0.3)',
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div
                style={{
                  fontFamily: 'var(--dm-font-body)',
                  fontSize: '11px',
                  color: 'var(--dm-text-muted)',
                }}
              >
                Weekly Lead Flow
              </div>
              {/* Stylized bars */}
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 60 }}>
                {[40, 65, 45, 80, 55, 70, 90].map((h, i) => (
                  <div
                    key={i}
                    style={{
                      flex: 1,
                      height: `${h}%`,
                      borderRadius: 4,
                      background:
                        i === 6
                          ? 'var(--dm-gradient-primary)'
                          : 'oklch(0.75 0.15 75 / 0.2)',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Chart placeholder 2 */}
            <div
              style={{
                flex: 1,
                height: 120,
                borderRadius: 12,
                background: 'oklch(0.18 0.02 65 / 0.6)',
                border: '1px solid oklch(0.25 0.02 65 / 0.3)',
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div
                style={{
                  fontFamily: 'var(--dm-font-body)',
                  fontSize: '11px',
                  color: 'var(--dm-text-muted)',
                }}
              >
                Conversion
              </div>
              <div
                style={{
                  fontFamily: 'var(--dm-font-display)',
                  fontSize: '28px',
                  fontWeight: 800,
                  color: 'var(--dm-accent-sage)',
                }}
              >
                12.4%
              </div>
              <div
                style={{
                  fontFamily: 'var(--dm-font-body)',
                  fontSize: '10px',
                  color: 'var(--dm-accent-sage)',
                }}
              >
                ↑ 2.1% vs last week
              </div>
            </div>
          </div>

          {/* Activity feed placeholder */}
          <div
            style={{
              borderRadius: 12,
              background: 'oklch(0.18 0.02 65 / 0.4)',
              border: '1px solid oklch(0.25 0.02 65 / 0.2)',
              padding: 12,
            }}
          >
            <div
              style={{
                fontFamily: 'var(--dm-font-body)',
                fontSize: '11px',
                color: 'var(--dm-text-muted)',
                marginBottom: 8,
              }}
            >
              Recent Activity
            </div>
            {['New lead: Sarah M. — Web Design', 'Call completed: John D. — Booked', 'Pipeline: 3 leads moved to qualified'].map(
              (item, i) => (
                <div
                  key={i}
                  style={{
                    padding: '6px 0',
                    fontFamily: 'var(--dm-font-body)',
                    fontSize: '11px',
                    color: 'var(--dm-text-body)',
                    borderBottom:
                      i < 2 ? '1px solid oklch(0.25 0.02 65 / 0.2)' : 'none',
                  }}
                >
                  {item}
                </div>
              ),
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Scene ──

export function DashboardScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const mockupRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const statsAnimated = useRef(false);
  const isMobile = useRef(false);

  // Check if mobile on mount
  const checkMobile = useCallback(() => {
    isMobile.current = typeof window !== 'undefined' && window.innerWidth < 768;
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    checkMobile();

    // Reduced motion check
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      if (prefersReducedMotion) {
        // Show everything static
        if (mockupRef.current) {
          mockupRef.current.style.opacity = '1';
          mockupRef.current.style.transform = 'none';
        }
        section.querySelectorAll<HTMLElement>('.dm-card-glass').forEach((card) => {
          card.style.opacity = '1';
          card.style.transform = 'none';
        });
        statsAnimated.current = true;
        return;
      }

      // Mockup entry animation
      if (mockupRef.current) {
        const mockupEl = mockupRef.current;
        gsap.fromTo(
          mockupEl,
          {
            y: 80,
            opacity: 0,
            rotateX: isMobile.current ? 0 : -15,
          },
          {
            y: 0,
            opacity: 1,
            rotateX: isMobile.current ? 0 : -8,
            duration: 1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: mockupEl,
              start: 'top 75%',
              toggleActions: 'play none none reverse',
            },
            onStart: () => { mockupEl.style.willChange = 'transform, opacity'; },
            onComplete: () => { mockupEl.style.willChange = 'auto'; },
          },
        );

        // Phase 5: Relax tilt — desktop only via matchMedia
        ScrollTrigger.matchMedia({
          '(min-width: 768px)': () => {
            gsap.to(mockupEl, {
              rotateX: 0,
              rotateY: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'center center',
                end: 'bottom top',
                scrub: true,
              },
            });
          },
        });
      }

      // Stat cards stagger in 0.3s after mockup
      STATS.forEach((_, i) => {
        const card = section.querySelector<HTMLElement>(`.dm-stat-card-${i}`);
        if (!card) return;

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
              trigger: statsRef.current,
              start: 'top 85%',
              toggleActions: 'play none none reverse',
              onEnter: () => {
                statsAnimated.current = true;
              },
            },
            delay: 0.3 + i * 0.1,
            onStart: () => { card.style.willChange = 'transform, opacity'; },
            onComplete: () => { card.style.willChange = 'auto'; },
          },
        );
      });

      // Phase 5: Parallax for stat cards — desktop only via matchMedia
      ScrollTrigger.matchMedia({
        '(min-width: 768px)': () => {
          STATS.forEach((_, i) => {
            const card = section.querySelector(`.dm-stat-card-${i}`);
            if (!card) return;

            gsap.to(card, {
              yPercent: -8 + i * 3,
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
  }, [checkMobile]);

  return (
    <section
      ref={sectionRef}
      id="dashboard"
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
        05 / 07
      </div>

      {/* Glow halo behind mockup */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '80%',
          maxWidth: 1000,
          height: '60%',
          background: 'radial-gradient(ellipse at center, oklch(0.75 0.15 75 / 0.08), transparent 70%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Content */}
      <div
        style={{
          maxWidth: 'var(--dm-max-width)',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {/* Section heading */}
        <div style={{ textAlign: 'center', marginBottom: 'var(--dm-space-lg)' }}>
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
            Dashboard Preview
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
            See your pipeline{' '}
            <span
              style={{
                background: 'var(--dm-gradient-primary)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              come alive
            </span>
          </h2>
        </div>

        {/* 3D Mockup Frame */}
        <div
          ref={mockupRef}
          style={{
            perspective: '1200px',
            width: '100%',
            display: 'flex',
            justifyContent: 'center',
            opacity: 0,
            willChange: 'transform, opacity',
          }}
        >
          <div
            className="dm-mockup-3d"
            style={{
              transform: 'rotateX(-8deg) rotateY(4deg)',
              transformStyle: 'preserve-3d',
              width: '100%',
              maxWidth: 900,
            }}
          >
            <DashboardMockup />
          </div>
        </div>

        {/* Stat cards */}
        <div
          ref={statsRef}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'var(--dm-space-sm)',
            justifyContent: 'center',
            marginTop: 'var(--dm-space-lg)',
            width: '100%',
            maxWidth: 960,
          }}
        >
          {STATS.map((stat, i) => (
            <StatCardComponent
              key={i}
              stat={stat}
              index={i}
              animated={statsAnimated.current}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
