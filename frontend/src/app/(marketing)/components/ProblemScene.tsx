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
import { User, Mail, Users, TrendingUp } from 'lucide-react';
import { FeastFamineShader } from './FeastFamineShader';
import { GridBackground } from './GridBackground';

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

const NarrativeItems = [
  {
    Icon: User,
    p4Title: "It's not you.",
    p4Desc: "Finding clients is a different skill entirely.",
    p5Title: "But finding clients?",
    p5Desc: "That's a different skill entirely.",
  },
  {
    Icon: Mail,
    p4Title: "It's not simple.",
    p4Desc: "Cold emails go unanswered.",
    p5Title: "Cold emails",
    p5Desc: "go unanswered.",
  },
  {
    Icon: Users,
    p4Title: "It's not predictable.",
    p4Desc: "Referrals are unpredictable.",
    p5Title: "Referrals",
    p5Desc: "are unpredictable.",
  },
  {
    Icon: TrendingUp,
    p4Title: "It's not consistent.",
    p4Desc: "And your pipeline stays empty.",
    p5Title: "And your pipeline",
    p5Desc: "stays empty.",
  },
];

const EMOTIONAL_STATES = [
  { threshold: 0.0,  text: 'High Motivation',        color: 'var(--dm-accent-amber)' },
  { threshold: 0.3,  text: 'Doubt Creeping In',       color: 'var(--dm-accent-coral)' },
  { threshold: 0.55, text: 'Where Are The Clients?',   color: 'var(--dm-accent-sage)' },
  { threshold: 0.8,  text: 'Burnout',                  color: 'var(--dm-text-muted)' },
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
  const centerHeadlineRef = useRef<HTMLDivElement>(null);
  const leftColumnRef = useRef<HTMLDivElement>(null);
  const verticalDividerRef = useRef<HTMLDivElement>(null);
  const bottomPillRef = useRef<HTMLDivElement>(null);
  const itemsRefs = useRef<(HTMLDivElement | null)[]>([]);
  const horizontalDividerRefs = useRef<(HTMLDivElement | null)[]>([]);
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
      
      // Statically layout Phase 5 for reduced motion
      if (leftColumnRef.current) {
        gsap.set(leftColumnRef.current, { opacity: 1, x: 0, y: 0 });
      }
      if (verticalDividerRef.current) {
        gsap.set(verticalDividerRef.current, { opacity: 1, scaleY: 1 });
      }
      horizontalDividerRefs.current.forEach((divider) => {
        if (divider) gsap.set(divider, { opacity: 1 });
      });
      
      // Position right-side elements in their row coordinates
      itemsRefs.current.forEach((item, i) => {
        if (!item) return;
        const deltas = [
          { x: '44vw', y: '-30vh' },
          { x: '22vw', y: '-14vh' },
          { x: '0vw', y: '2vh' },
          { x: '-22vw', y: '18vh' },
        ];
        const delta = deltas[i];
        if (delta) {
          gsap.set(item, { x: delta.x, y: delta.y, opacity: 1 });
        }
        const innerP4 = item.querySelector('.dm-item-p4');
        const innerP5 = item.querySelector('.dm-item-p5');
        if (innerP4) gsap.set(innerP4, { opacity: 0 });
        if (innerP5) gsap.set(innerP5, { opacity: 1 });
      });

      // Hide center elements
      if (centerHeadlineRef.current) gsap.set(centerHeadlineRef.current, { opacity: 0 });
      if (bottomPillRef.current) gsap.set(bottomPillRef.current, { opacity: 0 });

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

    labelRefs.current.forEach((ref) => addWillAnimate(ref));
    
    // Add new animated elements to GPU will-change list
    addWillAnimate(centerHeadlineRef.current);
    addWillAnimate(leftColumnRef.current);
    addWillAnimate(verticalDividerRef.current);
    addWillAnimate(bottomPillRef.current);
    itemsRefs.current.forEach((ref) => addWillAnimate(ref));
    horizontalDividerRefs.current.forEach((ref) => addWillAnimate(ref));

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

      // Fade in grid alongside overlay
      tl.fromTo(
        '.dm-problem-grid',
        { opacity: 0 },
        { opacity: 1, duration: 0.3, ease: 'power2.out' },
        0
      );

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

      // ── Phase 4: Centered elements reveal (2.7–3.9) ──
      if (copyGroupRef.current) {
        gsap.set(copyGroupRef.current, {
          x: 0,
          y: 0,
          xPercent: 0,
          yPercent: 0,
          scale: 1,
          opacity: 1,
        });
      }

      // Reveal Center Headline Group
      if (centerHeadlineRef.current) {
        tl.fromTo(
          centerHeadlineRef.current,
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' },
          2.7
        );
      }

      // Reveal the 4 Column items staggered
      itemsRefs.current.forEach((item, i) => {
        if (!item) return;
        const startTime = 2.9 + i * 0.25;
        tl.fromTo(
          item,
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' },
          startTime
        );
      });

      // Reveal the Bottom Pill
      if (bottomPillRef.current) {
        tl.fromTo(
          bottomPillRef.current,
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' },
          3.7
        );
      }

      // ── Phase 5: Transition to Editorial Split Layout (3.9–4.3) ──
      const durationP5 = 0.4;
      const easeP5 = 'power2.inOut';

      // 1. Center Headline Group translates left and fades out
      if (centerHeadlineRef.current) {
        tl.to(
          centerHeadlineRef.current,
          {
            x: '-21vw',
            opacity: 0,
            duration: durationP5,
            ease: easeP5,
          },
          3.9
        );
      }

      // 2. Bottom Pill translates left and up, fades out border/glow/content
      if (bottomPillRef.current) {
        tl.to(
          bottomPillRef.current,
          {
            x: '-21vw',
            y: '-20vh',
            borderColor: 'transparent',
            backgroundColor: 'transparent',
            boxShadow: 'none',
            opacity: 0,
            duration: durationP5,
            ease: easeP5,
          },
          3.9
        );
      }

      // 3. Left Column Group fades in and settles
      if (leftColumnRef.current) {
        tl.fromTo(
          leftColumnRef.current,
          { x: '10vw', opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: durationP5,
            ease: easeP5,
          },
          3.9
        );
      }

      // 4. Center vertical divider fades in
      if (verticalDividerRef.current) {
        tl.fromTo(
          verticalDividerRef.current,
          { opacity: 0, scaleY: 0.6 },
          {
            opacity: 1,
            scaleY: 1,
            duration: durationP5,
            ease: easeP5,
          },
          3.9
        );
      }

      // 5. Translate the 4 items to stack as rows + cross-fade inner content
      itemsRefs.current.forEach((item, i) => {
        if (!item) return;
        const deltas = [
          { x: '44vw', y: '-30vh' },
          { x: '22vw', y: '-14vh' },
          { x: '0vw', y: '2vh' },
          { x: '-22vw', y: '18vh' },
        ];
        const delta = deltas[i];
        if (delta) {
          tl.to(
            item,
            {
              x: delta.x,
              y: delta.y,
              duration: durationP5,
              ease: easeP5,
            },
            3.9
          );
        }

        const innerP4 = item.querySelector('.dm-item-p4');
        const innerP5 = item.querySelector('.dm-item-p5');
        if (innerP4) {
          tl.to(innerP4, { opacity: 0, duration: durationP5, ease: easeP5 }, 3.9);
        }
        if (innerP5) {
          tl.to(innerP5, { opacity: 1, duration: durationP5, ease: easeP5 }, 3.9);
        }
      });

      // 6. Horizontal divider lines fade in
      horizontalDividerRefs.current.forEach((divider) => {
        if (!divider) return;
        tl.fromTo(
          divider,
          { opacity: 0 },
          { opacity: 1, duration: durationP5, ease: easeP5 },
          3.9
        );
      });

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
      className="dm-scene-dark bg-black"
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
          backgroundColor: '#000000',
          opacity: 0,
          zIndex: 0,
        }}
      />

      {/* Grid Background */}
      <GridBackground opacity={0.03} className="dm-problem-grid z-[1]" />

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
            color: 'var(--dm-text-muted)',
          }}
        >
          Motivation
        </span>
        <div
          style={{
            width: '100%',
            height: 4,
            borderRadius: 2,
            backgroundColor: 'var(--dm-border-subtle)',
            overflow: 'hidden',
          }}
        >
          <div
            ref={motivationBarRef}
            style={{
              width: '100%',
              height: '100%',
              borderRadius: 2,
              background: 'linear-gradient(90deg, var(--dm-accent-amber), var(--dm-accent-sage), var(--dm-border))',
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
          color: 'var(--dm-accent-amber)',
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

      {/* Narrative container wrapper — fills viewport, scales/fades in Phase 6 */}
      <div
        ref={copyGroupRef}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 4,
          pointerEvents: 'none',
        }}
      >
        {/* Phase 4 Centered Headline Group */}
        <div
          ref={centerHeadlineRef}
          style={{
            position: 'absolute',
            top: '12vh',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '90%',
            maxWidth: '800px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            opacity: 0,
          }}
        >
          <h2
            style={{
              fontFamily: 'var(--dm-font-display)',
              fontSize: 'var(--dm-text-3xl)',
              fontWeight: 500,
              lineHeight: 1.15,
              color: 'var(--dm-text-primary)',
              letterSpacing: '-0.02em',
            }}
          >
            {"You're"} <span style={{ color: 'var(--dm-accent-amber)' }}>incredible</span> at what you do.
          </h2>
          {/* Divider: ─── + ─── */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '24px' }}>
            <div style={{ height: '1px', width: '80px', background: 'linear-gradient(90deg, transparent, var(--dm-accent-amber))' }} />
            <span style={{ color: 'var(--dm-accent-amber)', fontSize: '18px', fontWeight: 300, lineHeight: 1 }}>+</span>
            <div style={{ height: '1px', width: '80px', background: 'linear-gradient(-90deg, transparent, var(--dm-accent-amber))' }} />
          </div>
        </div>

        {/* Phase 5 Left Column Group */}
        <div
          ref={leftColumnRef}
          style={{
            position: 'absolute',
            left: '8vw',
            top: '22vh',
            width: '32vw',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            textAlign: 'left',
            opacity: 0,
          }}
        >
          <h2
            style={{
              fontFamily: 'var(--dm-font-display)',
              fontSize: 'var(--dm-text-3xl)',
              fontWeight: 500,
              lineHeight: 1.15,
              color: 'var(--dm-text-primary)',
              letterSpacing: '-0.02em',
            }}
          >
            {"You're"}<br />
            <span style={{ color: 'var(--dm-accent-amber)' }}>incredible</span><br />
            at what<br />
            you do.
          </h2>
          {/* Divider: ─── + ─── (Left-aligned, scaled down) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '20px', transformOrigin: 'left center', transform: 'scale(0.8)' }}>
            <div style={{ height: '1px', width: '60px', background: 'linear-gradient(90deg, transparent, var(--dm-accent-amber))' }} />
            <span style={{ color: 'var(--dm-accent-amber)', fontSize: '16px', fontWeight: 300, lineHeight: 1 }}>+</span>
            <div style={{ height: '1px', width: '60px', background: 'linear-gradient(-90deg, transparent, var(--dm-accent-amber))' }} />
          </div>
          {/* Salesperson text */}
          <p
            style={{
              marginTop: '40px',
              fontFamily: 'var(--dm-font-body)',
              fontSize: 'var(--dm-text-base)',
              fontWeight: 400,
              lineHeight: 1.6,
              color: 'var(--dm-accent-amber)',
            }}
          >
            {"You didn't become a freelancer"}<br />
            {"to become a salesperson."}
          </p>
        </div>

        {/* Phase 5 Center Vertical Divider */}
        <div
          ref={verticalDividerRef}
          style={{
            position: 'absolute',
            left: '46vw',
            top: '20vh',
            bottom: '20vh',
            width: '1px',
            background: 'linear-gradient(180deg, transparent, rgba(255, 229, 102, 0.5), transparent)',
            opacity: 0,
            zIndex: 3,
          }}
        >
          <div style={{
            position: 'absolute',
            top: 0,
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            backgroundColor: 'var(--dm-accent-amber)',
            boxShadow: '0 0 8px rgba(255, 229, 102, 0.8)',
          }} />
          <div style={{
            position: 'absolute',
            bottom: 0,
            left: '50%',
            transform: 'translate(-50%, 50%)',
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            backgroundColor: 'var(--dm-accent-amber)',
            boxShadow: '0 0 8px rgba(255, 229, 102, 0.8)',
          }} />
        </div>

        {/* 4 Columns/Rows */}
        {NarrativeItems.map((item, i) => {
          const IconComponent = item.Icon;
          return (
            <div
              key={i}
              ref={(el) => { itemsRefs.current[i] = el; }}
              style={{
                position: 'absolute',
                left: `${8 + i * 22}vw`,
                width: '19vw',
                top: '52vh',
                display: 'flex',
                flexDirection: 'column',
                opacity: 0,
              }}
            >
              {/* Inner Phase 4 Layout (centered column) */}
              <div
                className="dm-item-p4"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  opacity: 1,
                }}
              >
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  border: '1px solid rgba(255, 229, 102, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '16px',
                  boxShadow: '0 0 16px rgba(255, 229, 102, 0.05)',
                }}>
                  <IconComponent size={24} color="var(--dm-accent-amber)" />
                </div>
                <h3 style={{
                  fontFamily: 'var(--dm-font-display)',
                  fontSize: 'var(--dm-text-base)',
                  fontWeight: 600,
                  color: 'var(--dm-accent-amber)',
                  lineHeight: 1.2,
                }}>
                  {item.p4Title}
                </h3>
                <div style={{
                  width: '24px',
                  height: '1px',
                  backgroundColor: 'rgba(255, 229, 102, 0.2)',
                  margin: '8px 0',
                }} />
                <p style={{
                  fontFamily: 'var(--dm-font-body)',
                  fontSize: 'var(--dm-text-xs)',
                  color: 'var(--dm-text-muted)',
                  lineHeight: 1.4,
                }}>
                  {item.p4Desc}
                </p>
              </div>

              {/* Inner Phase 5 Layout (horizontal row) */}
              <div
                className="dm-item-p5"
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: '20px',
                  opacity: 0,
                  pointerEvents: 'none',
                }}
              >
                <div style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  border: '1px solid rgba(255, 229, 102, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 0 16px rgba(255, 229, 102, 0.05)',
                }}>
                  <IconComponent size={22} color="var(--dm-accent-amber)" />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' }}>
                  <h3 style={{
                    fontFamily: 'var(--dm-font-display)',
                    fontSize: 'var(--dm-text-base)',
                    fontWeight: 600,
                    color: 'var(--dm-text-primary)',
                    lineHeight: 1.2,
                  }}>
                    {item.p5Title}
                  </h3>
                  <p style={{
                    marginTop: '4px',
                    fontFamily: 'var(--dm-font-body)',
                    fontSize: 'var(--dm-text-xs)',
                    color: 'var(--dm-text-muted)',
                    lineHeight: 1.4,
                  }}>
                    {item.p5Desc}
                  </p>
                </div>
              </div>
            </div>
          );
        })}

        {/* Phase 5 Horizontal Dividers between rows */}
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            ref={(el) => { horizontalDividerRefs.current[idx] = el; }}
            style={{
              position: 'absolute',
              left: '52vw',
              width: '40vw',
              top: `${30 + idx * 16}vh`,
              height: '1px',
              backgroundColor: 'rgba(255, 229, 102, 0.1)',
              opacity: 0,
              zIndex: 2,
            }}
          />
        ))}

        {/* Phase 4 Centered Bottom Pill */}
        <div
          ref={bottomPillRef}
          style={{
            position: 'absolute',
            bottom: '12vh',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 4,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '12px 24px',
            borderRadius: '9999px',
            border: '1px solid rgba(255, 229, 102, 0.2)',
            background: 'rgba(24, 25, 18, 0.6)',
            boxShadow: '0 0 20px rgba(255, 229, 102, 0.1)',
            opacity: 0,
          }}
        >
          <span style={{ color: 'var(--dm-accent-amber)', opacity: 0.6, fontSize: '18px', fontWeight: 300, lineHeight: 1 }}>+</span>
          <span
            style={{
              fontFamily: 'var(--dm-font-body)',
              fontSize: 'var(--dm-text-base)',
              color: 'var(--dm-text-body)',
              whiteSpace: 'nowrap',
            }}
          >
            {"You didn't become a freelancer to become a salesperson."}
          </span>
          <span style={{ color: 'var(--dm-accent-amber)', opacity: 0.6, fontSize: '18px', fontWeight: 300, lineHeight: 1 }}>+</span>
        </div>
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
          background: 'var(--dm-light-left)',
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
          background: 'var(--dm-light-right)',
          opacity: 0,
          zIndex: 3,
          pointerEvents: 'none',
        }}
      />
    </section>
  );
}
