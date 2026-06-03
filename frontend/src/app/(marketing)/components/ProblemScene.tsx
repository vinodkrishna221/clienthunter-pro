'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FeastFamineShader } from './FeastFamineShader';

gsap.registerPlugin(ScrollTrigger);

/**
 * ProblemScene — "The Feast-or-Famine Cycle"
 *
 * ScrollTrigger pinned scene. As the user scrolls through ~3x viewport height:
 * 1. WebGL feast-or-famine graph draws
 * 2. Peak/valley labels appear dynamically when the graph reaches them
 * 3. 5 copy lines reveal sequentially with soft blur
 * 4. Final line triggers atmosphere shift and dims the graph
 */

const COPY_LINES = [
  { text: "You're incredible at what you do.", accent: false },
  { text: "But finding clients? That's a different skill entirely.", accent: false },
  { text: 'Cold emails go unanswered. Referrals are unpredictable.', accent: false },
  { text: "You didn't become a freelancer to become a salesperson.", accent: false },
  { text: 'What if the clients came to you?', accent: true },
];

// Labels for peaks and valleys (x position maps to progress 0-1020 conceptually)
const GRAPH_LABELS = [
  { x: 140, y: 50, text: 'Busy month', type: 'peak' as const },
  { x: 240, y: 178, text: 'Where are the clients?', type: 'valley' as const },
  { x: 340, y: 30, text: 'Referral came through', type: 'peak' as const },
  { x: 440, y: 185, text: 'Drought', type: 'valley' as const },
  { x: 540, y: 60, text: 'Busy again', type: 'peak' as const },
  { x: 740, y: 50, text: 'Lucky break', type: 'peak' as const },
  { x: 840, y: 178, text: 'Back to zero', type: 'valley' as const },
];

export function ProblemScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const copyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bgRef = useRef<HTMLDivElement>(null);

  // Refs for WebGL state (avoiding React re-renders on scrub)
  const progressRef = useRef(0);
  const climaxFadeRef = useRef(0);

  useEffect(() => {
    const section = sectionRef.current;
    const wrapper = wrapperRef.current;
    if (!section || !wrapper) return;

    // Phase 5: prefers-reduced-motion check
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      // Show all content immediately
      labelRefs.current.forEach((label) => {
        if (label) gsap.set(label, { opacity: 1, y: 0, clearProps: 'all' });
      });
      copyRefs.current.forEach((ref) => {
        if (ref) gsap.set(ref, { opacity: 1, y: 0, scale: 1, clearProps: 'all' });
      });
      progressRef.current = 1.0;
      return;
    }

    const ctx = gsap.context(() => {
      // Master timeline — pinned, scrubbed across 3.5x viewport height
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=350%',
          pin: true,
          scrub: 1,
          anticipatePin: 1,
        },
      });

      // Proxy object for animating WebGL uniforms
      const webglState = { progress: 0, climaxFade: 0 };

      // Phase 1: Draw the WebGL graph (takes 1.5 seconds in timeline time)
      tl.to(
        webglState,
        {
          progress: 1.0,
          duration: 1.5,
          ease: 'none',
          onUpdate: () => {
            progressRef.current = webglState.progress;
          },
        },
        0,
      );

      // Phase 1.5: Show graph labels exactly when the graph passes their X position
      labelRefs.current.forEach((label, i) => {
        if (!label) return;
        const graphLabel = GRAPH_LABELS[i];
        if (!graphLabel) return;
        const appearTime = (graphLabel.x / 1020) * 1.5; // Sync with progress line
        tl.fromTo(
          label,
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.3,
            ease: 'power2.out',
            onStart: () => { label.style.willChange = 'transform, opacity'; },
            onComplete: () => { label.style.willChange = 'auto'; },
          },
          appearTime,
        );
      });

      // Phase 2: Copy lines reveal one by one with soft blur
      copyRefs.current.forEach((ref, i) => {
        if (!ref) return;
        const startTime = 1.0 + i * 0.5;

        if (i < COPY_LINES.length - 1) {
          // Normal lines — fade up
          tl.fromTo(
            ref,
            { opacity: 0, y: 40 },
            {
              opacity: 1,
              y: 0,
              duration: 0.5,
              ease: 'power2.out',
              onStart: () => { ref.style.willChange = 'transform, opacity'; },
              onComplete: () => { ref.style.willChange = 'auto'; },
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
              duration: 0.6,
              ease: 'power3.out',
              onStart: () => { ref.style.willChange = 'transform, opacity'; },
              onComplete: () => { ref.style.willChange = 'auto'; },
            },
            startTime,
          );

          // Climax graph fade (dim graph so text pops)
          tl.to(
            webglState,
            {
              climaxFade: 1.0,
              duration: 0.8,
              ease: 'power2.inOut',
              onUpdate: () => {
                climaxFadeRef.current = webglState.climaxFade;
              },
            },
            startTime,
          );
        }
      });

      // Phase 3: Atmosphere transition — background brightens with warm glow
      if (bgRef.current) {
        tl.to(
          bgRef.current,
          {
            opacity: 1,
            duration: 0.8,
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
        {/* Section heading — Phase 5: promoted to h2 for heading hierarchy */}
        <h2
          style={{
            fontFamily: 'var(--dm-font-display)',
            fontSize: 'var(--dm-text-xs)',
            color: 'var(--dm-accent-coral)',
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            marginBottom: 'var(--dm-space-sm)',
            fontWeight: 600,
          }}
        >
          The Problem
        </h2>

        {/* Graph Container (now just holds labels, shader is full-screen in background) */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: 800,
            aspectRatio: '5 / 1.5',
            marginBottom: 'var(--dm-space-lg)',
          }}
        >
          {/* Background WebGL Shader */}
          <FeastFamineShader
            progressRef={progressRef}
            climaxFadeRef={climaxFadeRef}
          />

          {/* Graph labels */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
            }}
          >
            {GRAPH_LABELS.map((label, i) => (
              <div
                key={i}
                ref={(el) => { labelRefs.current[i] = el; }}
                className={`dm-graph-label dm-graph-label-item dm-graph-label-${label.type}`}
                style={{
                  position: 'absolute',
                  left: `${(label.x / 1020) * 100}%`,
                  top: `${(label.y / 260) * 100}%`,
                  transform: 'translate(-50%, 0)',
                  whiteSpace: 'nowrap',
                  opacity: 0,
                  // Text shadows for better legibility against the glowing line
                  textShadow: '0 2px 4px rgba(0,0,0,0.8), 0 0 10px rgba(0,0,0,0.5)',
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
                  ? 'var(--dm-text-2xl)' // back to 2xl to prevent breaking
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
                      whiteSpace: 'nowrap',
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
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 50% 120%, oklch(0.25 0.05 45 / 0.8) 0%, oklch(0.12 0.02 65 / 0) 70%)',
          opacity: 0,
          zIndex: 2,
          pointerEvents: 'none',
        }}
      />
    </section>
  );
}
