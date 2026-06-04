// PERF: ProblemScene — Optimized drop-in replacement
//
// Changes applied:
// 1. scrub: 1 → scrub: 0.6 — reduces GSAP ticker coupling to scroll, less contention with shader rAF
// 2. Phase 5: left:'8%' → x:'calc(8vw - 50%)' — translate-only animation, no layout reflow
// 3. Phase 6: Removed filter:'blur(8px)' from copyGroupRef — scale+opacity only (WebGL blur provides defocus)
// 4. Phase 7: Cached window.innerHeight before timeline construction — no forced layout during fromTo
// 5. willChange: Replaced per-element onStart/onComplete toggling with CSS class .dm-will-animate
//    applied once before timeline and removed on cleanup
// 6. Month labels: Grouped 8 individual tl.fromTo() calls into a single sub-timeline
//    positioned at the collective start time for reduced GSAP overhead
// 7. IntersectionObserver on sectionRef: kills ScrollTrigger when section is off-screen,
//    preventing GSAP from computing scrub positions for invisible elements
// 8. Emotional label: Removed CSS animation: dm-emotional-pulse — replaced with a
//    looping GSAP tween that pauses when Phase 2b exits

'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FeastFamineShader } from './FeastFamineShader';

gsap.registerPlugin(ScrollTrigger);

/**
 * ProblemScene — Cinematic "Feast-or-Famine" scroll experience (perf-optimized)
 *
 * 7-phase ScrollTrigger pinned section (~6× viewport height):
 * 1. Background fades in from black
 * 2. Waveform draws with month labels + motivation bar + emotional label
 * 3. Waveform first blur (defocus background)
 * 4. 4 copy lines enter center one-by-one (grand entrance)
 * 5. Copy lines slide left + shrink
 * 6. Everything blurs: waveform deepens, copy lines scale to 0
 * 7. Climax text rises from below + dual radial lights
 */

const SUPPORT_LINES = [
  "You're incredible at what you do.",
  "But finding clients? That's a different skill entirely.",
  'Cold emails go unanswered. Referrals are unpredictable.',
  "You didn't become a freelancer to become a salesperson.",
];

const EMOTIONAL_STATES = [
  { threshold: 0.0,  text: 'High Motivation',        color: 'oklch(0.75 0.15 75)' },
  { threshold: 0.3,  text: 'Doubt Creeping In',       color: 'oklch(0.65 0.08 70)' },
  { threshold: 0.55, text: 'Where Are The Clients?',   color: 'oklch(0.55 0.12 30)' },
  { threshold: 0.8,  text: 'Burnout',                  color: 'oklch(0.35 0.05 30)' },
];

// Month labels positioned at wave peaks and valleys
// Wave: sin(x * 2π * 5.1 - 2.82) * 0.15, centered at y=50%
// Peaks at UV y≈0.65 → CSS top≈35%, Valleys at UV y≈0.35 → CSS top≈65%
const MONTH_LABELS: Array<{
  x: number;
  top: number;
  text: string;
  type: 'peak' | 'valley';
}> = [
  { x: 13.7, top: 29,  text: 'Month 1', type: 'peak' },
  { x: 23.5, top: 71,  text: 'Month 2', type: 'valley' },
  { x: 33.3, top: 29,  text: 'Month 3', type: 'peak' },
  { x: 43.1, top: 71,  text: 'Month 4', type: 'valley' },
  { x: 52.9, top: 29,  text: 'Month 5', type: 'peak' },
  { x: 62.7, top: 71,  text: 'Month 6', type: 'valley' },
  { x: 72.5, top: 29,  text: 'Month 7', type: 'peak' },
  { x: 82.3, top: 71,  text: 'Month 8', type: 'valley' },
];

export function ProblemScene() {
  const sectionRef = useRef<HTMLElement>(null);
  const bgOverlayRef = useRef<HTMLDivElement>(null);
  const emotionalLabelRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const motivationBarRef = useRef<HTMLDivElement>(null);
  const copyGroupRef = useRef<HTMLDivElement>(null);
  const copyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const climaxRef = useRef<HTMLDivElement>(null);
  const lightLeftRef = useRef<HTMLDivElement>(null);
  const lightRightRef = useRef<HTMLDivElement>(null);

  // Refs for WebGL state (no React re-renders during scrub)
  const progressRef = useRef(0);
  const climaxFadeRef = useRef(0);
  const blurRef = useRef(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    // Prefers-reduced-motion: show everything immediately
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      if (bgOverlayRef.current) gsap.set(bgOverlayRef.current, { opacity: 1 });
      labelRefs.current.forEach((ref) => {
        if (ref) gsap.set(ref, { opacity: 1, clearProps: 'all' });
      });
      if (motivationBarRef.current) {
        motivationBarRef.current.style.transform = 'scaleX(1)';
      }
      copyRefs.current.forEach((ref) => {
        if (ref) gsap.set(ref, { opacity: 1, y: 0, scale: 1, clearProps: 'all' });
      });
      if (copyGroupRef.current) {
        gsap.set(copyGroupRef.current, { clearProps: 'all' });
      }
      if (climaxRef.current) {
        gsap.set(climaxRef.current, { opacity: 1, y: 0, clearProps: 'all' });
        // Solid text for reduced-motion (no gradient)
        const climax = climaxRef.current;
        climax.style.background = 'none';
        climax.style.webkitBackgroundClip = 'unset';
        climax.style.webkitTextFillColor = 'var(--dm-text-primary)';
        climax.style.backgroundClip = 'unset';
        climax.style.color = 'var(--dm-text-primary)';
      }
      if (lightLeftRef.current) gsap.set(lightLeftRef.current, { opacity: 1 });
      if (lightRightRef.current) gsap.set(lightRightRef.current, { opacity: 1 });
      progressRef.current = 1.0;
      return;
    }

    // ── PERF: Cache window.innerHeight before timeline build ──
    // Avoids forced layout reflow inside fromTo callback during scroll
    const cachedViewportHeight = window.innerHeight || 1000;

    // ── PERF: Apply will-change via CSS class instead of per-element toggling ──
    const animatedElements: HTMLElement[] = [];
    const addWillAnimate = (el: HTMLElement | null) => {
      if (el) {
        el.classList.add('dm-will-animate');
        animatedElements.push(el);
      }
    };

    addWillAnimate(bgOverlayRef.current);
    addWillAnimate(copyGroupRef.current);
    addWillAnimate(climaxRef.current);
    addWillAnimate(lightLeftRef.current);
    addWillAnimate(lightRightRef.current);
    labelRefs.current.forEach((ref) => addWillAnimate(ref));
    copyRefs.current.forEach((ref) => addWillAnimate(ref));

    // ── PERF: Emotional label pulse — looping GSAP tween instead of CSS animation ──
    let emotionalPulseTween: gsap.core.Tween | null = null;
    if (emotionalLabelRef.current) {
      addWillAnimate(emotionalLabelRef.current);
      emotionalPulseTween = gsap.to(emotionalLabelRef.current, {
        opacity: 0.4,
        duration: 1,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
        paused: true, // starts paused, activated in Phase 2b
      });
    }

    // ── IntersectionObserver: kill/recreate ScrollTrigger when off-screen ──
    let scrollTriggerInstance: ScrollTrigger | null = null;

    const ctx = gsap.context(() => {
      // Master timeline — 6× viewport scroll distance
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=600%',
          pin: true,
          scrub: 0.6, // PERF: reduced from 1 to 0.6 — less ticker coupling
          anticipatePin: 1,
        },
      });

      // Capture the ScrollTrigger instance for IntersectionObserver management
      scrollTriggerInstance = tl.scrollTrigger!;

      // Proxy for WebGL uniforms
      const webglState = { progress: 0, climaxFade: 0, blur: 0 };

      /*
       * Timeline phases (total = 6.0 units):
       *
       * Phase 1  (0.0–0.3)   Background fade in
       * Phase 2  (0.3–2.1)   Waveform draws + labels + motivation bar
       * Phase 2b (0.6–2.1)   Emotional state label (overlapping)
       * Phase 3  (2.1–2.7)   Waveform first blur (u_blur 0→0.6)
       * Phase 4  (2.7–3.9)   Copy lines enter center one-by-one
       * Phase 5  (3.9–4.3)   Copy lines slide left + shrink
       * Phase 6  (4.3–4.8)   Everything blurs out + copy exits + graph dims
       * Phase 7  (4.8–6.0)   Climax rises from below + radial lights
       */

      // ── Phase 1: Background fades in (0.0–0.3) ──
      if (bgOverlayRef.current) {
        tl.fromTo(
          bgOverlayRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.3, ease: 'power2.out' },
          0,
        );
      }

      // ── Phase 2: Waveform draws + month labels + motivation bar (0.3–2.1) ──
      tl.to(
        webglState,
        {
          progress: 1.0,
          duration: 1.8,
          ease: 'none',
          onUpdate: () => {
            progressRef.current = webglState.progress;
            // Sync motivation bar fill
            if (motivationBarRef.current) {
              motivationBarRef.current.style.transform = `scaleX(${webglState.progress})`;
            }
          },
        },
        0.3,
      );

      // ── PERF: Month labels grouped into a single sub-timeline ──
      const labelsTimeline = gsap.timeline();
      labelRefs.current.forEach((label, i) => {
        if (!label) return;
        const monthLabel = MONTH_LABELS[i];
        if (!monthLabel) return;
        // Label appears when progress reaches its x position
        // Offset relative to the sub-timeline's own start
        const relativeOffset = (monthLabel.x / 100) * 1.8;
        labelsTimeline.fromTo(
          label,
          { opacity: 0, y: monthLabel.type === 'peak' ? -8 : 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.2,
            ease: 'power2.out',
          },
          relativeOffset,
        );
      });
      // Position the entire sub-timeline at the Phase 2 start
      tl.add(labelsTimeline, 0.3);

      // ── Phase 2b: Emotional state label (0.6–2.1) ──
      if (emotionalLabelRef.current) {
        const labelEl = emotionalLabelRef.current;

        // Fade in + start pulse tween
        tl.fromTo(
          labelEl,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.3,
            ease: 'power2.out',
            onStart: () => {
              emotionalPulseTween?.resume();
            },
          },
          0.6,
        );

        // Update text via direct DOM manipulation
        const labelProxy = { value: 0 };
        tl.to(
          labelProxy,
          {
            value: 1.0,
            duration: 1.2,
            ease: 'none',
            onUpdate: () => {
              const p = labelProxy.value;
              let current = EMOTIONAL_STATES[0]!;
              for (let i = EMOTIONAL_STATES.length - 1; i >= 0; i--) {
                const state = EMOTIONAL_STATES[i];
                if (state && p >= state.threshold) {
                  current = state;
                  break;
                }
              }
              if (labelEl.textContent !== current.text) {
                labelEl.textContent = current.text;
              }
              labelEl.style.color = current.color;
            },
          },
          0.6,
        );

        // Fade out + pause pulse tween
        tl.to(
          labelEl,
          {
            opacity: 0,
            duration: 0.3,
            ease: 'power2.in',
            onComplete: () => {
              emotionalPulseTween?.pause();
            },
          },
          1.8,
        );
      }

      // ── Phase 3: Waveform first blur (2.1–2.7) ──
      tl.to(
        webglState,
        {
          blur: 0.6,
          duration: 0.6,
          ease: 'power2.inOut',
          onUpdate: () => {
            blurRef.current = webglState.blur;
          },
        },
        2.1,
      );

      // Fade out month labels during blur
      labelRefs.current.forEach((label) => {
        if (!label) return;
        tl.to(label, { opacity: 0, duration: 0.4 }, 2.1);
      });

      // Fade out motivation bar during blur
      if (motivationBarRef.current?.parentElement) {
        tl.to(motivationBarRef.current.parentElement, { opacity: 0, duration: 0.4 }, 2.1);
      }

      // ── Phase 4: Copy lines enter center one-by-one (2.7–3.9) ──
      // Set initial position of copy group (centered)
      if (copyGroupRef.current) {
        gsap.set(copyGroupRef.current, {
          left: '50%',
          top: '50%',
          xPercent: -50,
          yPercent: -50,
        });
      }

      copyRefs.current.forEach((ref, i) => {
        if (!ref) return;
        const startTime = 2.7 + i * 0.3;
        tl.fromTo(
          ref,
          { opacity: 0, y: 30, scale: 0.95 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.3,
            ease: 'power3.out',
          },
          startTime,
        );
      });

      // ── Phase 5: Copy lines slide left + shrink (3.9–4.3) ──
      // PERF: Using x/xPercent (translate) instead of left (layout property)
      if (copyGroupRef.current) {
        tl.to(
          copyGroupRef.current,
          {
            // Move from center (left:50%, xPercent:-50) to left:50%, x offset that
            // visually puts it at 8% from left edge.
            // x:'calc(8vw - 50%)' is not valid GSAP — use a fromTo to set the
            // translate explicitly. We set left to 8% as initial then animate xPercent.
            // Actually: we keep left:50% and animate xPercent from -50 to a value
            // that places the element at ~8% from left.
            // Since left is 50%, xPercent:-50 centers it. To move to 8%:
            // We need x offset = 8% - 50% = -42% of viewport width.
            // Use x with vw units for translate-only animation.
            x: '-42vw',
            xPercent: 0,
            scale: 0.75,
            duration: 0.4,
            ease: 'power3.inOut',
            onStart: () => {
              if (copyGroupRef.current) {
                copyGroupRef.current.style.textAlign = 'left';
              }
            },
          },
          3.9,
        );
      }

      // ── Phase 6: Everything blurs out + copy exits + graph dims (4.3–4.8) ──
      // Deepen waveform blur + dim graph
      tl.to(
        webglState,
        {
          blur: 1.0,
          climaxFade: 1.0,
          duration: 0.5,
          ease: 'power2.inOut',
          onUpdate: () => {
            blurRef.current = webglState.blur;
            climaxFadeRef.current = webglState.climaxFade;
          },
        },
        4.3,
      );

      // Copy lines: scale to 0 + fade out (NO CSS filter blur — WebGL blur handles defocus)
      if (copyGroupRef.current) {
        tl.to(
          copyGroupRef.current,
          {
            scale: 0,
            opacity: 0,
            duration: 0.5,
            ease: 'power2.in',
          },
          4.3,
        );
      }

      // ── Phase 7: Climax rises from below + radial lights (4.8–6.0) ──
      if (climaxRef.current) {
        gsap.set(climaxRef.current, { xPercent: -50, yPercent: -50 });

        // PERF: Using cachedViewportHeight instead of window.innerHeight (no forced layout)
        tl.fromTo(
          climaxRef.current,
          { y: cachedViewportHeight, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 1.2,
            ease: 'power3.out',
          },
          4.8,
        );
      }

      // Dual bottom corner radial lights
      if (lightLeftRef.current) {
        tl.to(lightLeftRef.current, { opacity: 1, duration: 1.0, ease: 'power2.inOut' }, 4.8);
      }
      if (lightRightRef.current) {
        tl.to(lightRightRef.current, { opacity: 1, duration: 1.0, ease: 'power2.inOut' }, 4.8);
      }
    }, section);

    // ── PERF: IntersectionObserver on sectionRef ──
    // Disables ScrollTrigger when section is far off-screen to prevent
    // GSAP from computing scrub positions for invisible elements
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (scrollTriggerInstance) {
            if (!entry.isIntersecting) {
              scrollTriggerInstance.disable(false);
            } else {
              scrollTriggerInstance.enable(true);
            }
          }
        }
      },
      {
        // Margin extends the detection zone so ScrollTrigger re-enables
        // slightly before the section enters the viewport
        rootMargin: '200px 0px',
        threshold: 0,
      },
    );
    sectionObserver.observe(section);

    return () => {
      // Cleanup will-change classes
      animatedElements.forEach((el) => el.classList.remove('dm-will-animate'));
      // Kill emotional pulse tween
      emotionalPulseTween?.kill();
      // Disconnect observer
      sectionObserver.disconnect();
      // Revert all GSAP context
      ctx.revert();
    };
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
      }}
    >
      {/* Background overlay — fades in from black */}
      <div
        ref={bgOverlayRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'oklch(0.12 0.02 65)',
          opacity: 0,
          zIndex: 0,
        }}
      />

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

      {/* WebGL Shader — full section */}
      <FeastFamineShader
        progressRef={progressRef}
        climaxFadeRef={climaxFadeRef}
        blurRef={blurRef}
      />

      {/* Month labels at wave peaks/valleys */}
      {MONTH_LABELS.map((label, i) => (
        <div
          key={i}
          ref={(el) => { labelRefs.current[i] = el; }}
          aria-hidden="true"
          className={`dm-graph-label dm-graph-label-${label.type}`}
          style={{
            position: 'absolute',
            left: `${label.x}%`,
            top: `${label.top}%`,
            transform: 'translate(-50%, 0)',
            whiteSpace: 'nowrap',
            opacity: 0,
            zIndex: 2,
            textShadow: '0 2px 4px rgba(0,0,0,0.8), 0 0 10px rgba(0,0,0,0.5)',
          }}
        >
          {label.text}
        </div>
      ))}

      {/* Motivation progress bar */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '8%',
          right: '8%',
          top: '78%',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--dm-font-display)',
            fontSize: 'var(--dm-text-xs)',
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
            color: 'oklch(0.65 0.02 80)',
          }}
        >
          Motivation
        </span>
        <div
          style={{
            width: '100%',
            height: 4,
            borderRadius: 2,
            backgroundColor: 'oklch(0.20 0.02 65)',
            overflow: 'hidden',
          }}
        >
          <div
            ref={motivationBarRef}
            style={{
              width: '100%',
              height: '100%',
              borderRadius: 2,
              background: 'linear-gradient(90deg, oklch(0.75 0.15 75), oklch(0.55 0.08 50), oklch(0.30 0.03 40))',
              transformOrigin: 'left center',
              transform: 'scaleX(0)',
            }}
          />
        </div>
      </div>

      {/* Emotional state label — upper center, GSAP-controlled pulse (no CSS animation) */}
      <div
        ref={emotionalLabelRef}
        aria-hidden="true"
        className="dm-emotional-label"
        style={{
          position: 'absolute',
          top: '12%',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 4,
          fontFamily: 'var(--dm-font-display)',
          fontSize: 'var(--dm-text-xs)',
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          color: 'oklch(0.75 0.15 75)',
          opacity: 0,
          // PERF: Removed animation: 'dm-emotional-pulse 2s ease-in-out infinite'
          // Replaced with GSAP looping tween (pauses when Phase 2b exits)
          pointerEvents: 'none',
          userSelect: 'none',
          whiteSpace: 'nowrap',
        }}
      >
        High Motivation
      </div>

      {/* 4 supporting copy lines — start centered, then slide left */}
      <div
        ref={copyGroupRef}
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          maxWidth: '65ch',
          width: '90%',
          zIndex: 4,
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--dm-space-md)',
          textAlign: 'center',
        }}
      >
        {SUPPORT_LINES.map((line, i) => {
          // Typographic rhythm: vary fonts, sizes, and colors for an editorial feel
          const isHighlight = i === 0 || i === 3;
          const isPunchline = i === 3;
          
          return (
            <div
              key={i}
              ref={(el) => { copyRefs.current[i] = el; }}
              className="dm-copy-reveal"
              style={{
                fontFamily: isHighlight ? 'var(--dm-font-display)' : 'var(--dm-font-body)',
                fontSize: i === 0 ? 'var(--dm-text-3xl)' : isPunchline ? 'var(--dm-text-2xl)' : 'var(--dm-text-xl)',
                fontWeight: isHighlight ? 500 : 400,
                lineHeight: 1.4,
                color: isPunchline ? 'var(--dm-accent-amber)' : isHighlight ? 'var(--dm-text-primary)' : 'var(--dm-text-muted)',
                opacity: 0,
                marginTop: isPunchline ? 'var(--dm-space-sm)' : 0,
                letterSpacing: isHighlight ? '-0.02em' : 'normal',
              }}
            >
              {line}
            </div>
          );
        })}
      </div>

      {/* Climax text — two lines, rises from below */}
      <div
        ref={climaxRef}
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          zIndex: 5,
          textAlign: 'center',
          opacity: 0,
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
        }}
      >
        {/* Line 1: plain warm cream */}
        <div
          style={{
            fontFamily: 'var(--dm-font-display)',
            fontSize: 'var(--dm-text-hero)',
            fontWeight: 400,
            lineHeight: 1.15,
            color: 'var(--dm-text-primary)',
          }}
        >
          What if the clients
        </div>
        {/* Line 2: bold + gradient + shimmer */}
        <div
          className="dm-climax-shimmer"
          style={{
            fontFamily: 'var(--dm-font-display)',
            fontSize: 'var(--dm-text-hero)',
            fontWeight: 800,
            lineHeight: 1.15,
            background: 'var(--dm-gradient-primary)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          came to you?
        </div>
      </div>

      {/* Dual bottom-corner radial lights */}
      <div
        ref={lightLeftRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '50%',
          height: '60%',
          background: 'radial-gradient(ellipse at 0% 100%, oklch(0.75 0.15 75 / 0.35) 0%, transparent 60%)',
          opacity: 0,
          zIndex: 3,
          pointerEvents: 'none',
        }}
      />
      <div
        ref={lightRightRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: 0,
          right: 0,
          width: '50%',
          height: '60%',
          background: 'radial-gradient(ellipse at 100% 100%, oklch(0.65 0.18 30 / 0.35) 0%, transparent 60%)',
          opacity: 0,
          zIndex: 3,
          pointerEvents: 'none',
        }}
      />
    </section>
  );
}
