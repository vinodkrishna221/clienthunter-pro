'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * CustomCursor — Radar Ping Cursor
 *
 * Multi-state cursor overlay with spring-physics lerp:
 * - Default: crosshair (+) centered on mouse
 * - Radar ping: every 2s, ring scales outward + fades
 * - Hover links: rotating scanning reticle
 * - Hover buttons: expanded reticle + "LOCK" text
 * - Touch devices: hidden entirely
 * - Viewport exit: fades out
 * - prefers-reduced-motion: hidden entirely, native cursor restored
 *
 * Performance: only transform + opacity animated (compositor-only)
 */

type CursorState = 'default' | 'link' | 'button' | 'button-filled' | 'hidden';

export function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const pingRef = useRef<HTMLDivElement>(null);
  const posRef = useRef({ x: 0, y: 0 }); // actual mouse position
  const renderPosRef = useRef({ x: 0, y: 0 }); // lerped render position
  const [state, setState] = useState<CursorState>('default');
  const [isVisible, setIsVisible] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(false);
  const rafRef = useRef<number>(0);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  // Detect touch devices and reduced motion preference
  useEffect(() => {
    // Phase 5: If reduced motion, hide cursor and restore native
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setPrefersReduced(true);
      document.documentElement.classList.remove('dm-cursor-none');
      return;
    }

    const isTouch =
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches;

    setIsTouchDevice(isTouch);

    if (isTouch) {
      document.documentElement.classList.remove('dm-cursor-none');
      return;
    }

    // Enable custom cursor mode
    document.documentElement.classList.add('dm-cursor-none');

    return () => {
      document.documentElement.classList.remove('dm-cursor-none');
    };
  }, []);

  // Mouse move tracking + hover state detection
  useEffect(() => {
    if (isTouchDevice || prefersReduced) return;

    const handleMouseMove = (e: MouseEvent) => {
      posRef.current = { x: e.clientX, y: e.clientY };

      // Detect hover target
      const target = e.target as HTMLElement;

      const isHidden =
        !target ||
        target.tagName === 'IFRAME' ||
        target.closest('iframe') ||
        target.closest('[data-cursor="hidden"]');

      if (isHidden) {
        setIsVisible(false);
        return;
      }

      if (!isVisible) setIsVisible(true);

      const isButtonFilled = target.closest('[data-cursor="button-filled"]');
      const isButton =
        target.closest('[data-cursor="button"]') ||
        target.closest('button') ||
        target.tagName === 'BUTTON';
      const isLink =
        target.closest('a') ||
        target.closest('[data-cursor="link"]') ||
        target.tagName === 'A';

      if (isButtonFilled) {
        setState('button-filled');
      } else if (isButton) {
        setState('button');
      } else if (isLink) {
        setState('link');
      } else {
        setState('default');
      }
    };

    const handleMouseLeave = () => setIsVisible(false);
    const handleMouseEnter = () => setIsVisible(true);

    document.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    document.documentElement.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
      document.documentElement.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, [isTouchDevice, prefersReduced, isVisible]);

  // rAF render loop with spring-physics lerp
  useEffect(() => {
    if (isTouchDevice || prefersReduced) return;

    const LERP = 0.15;

    const animate = () => {
      const dx = posRef.current.x - renderPosRef.current.x;
      const dy = posRef.current.y - renderPosRef.current.y;

      renderPosRef.current.x += dx * LERP;
      renderPosRef.current.y += dy * LERP;

      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${renderPosRef.current.x}px, ${renderPosRef.current.y}px, 0)`;
      }

      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafRef.current);
    };
  }, [isTouchDevice, prefersReduced]);

  // Radar ping every 2s
  useEffect(() => {
    if (isTouchDevice || prefersReduced) return;

    pingIntervalRef.current = setInterval(() => {
      if (pingRef.current && state === 'default') {
        // Reset animation
        pingRef.current.classList.remove('dm-cursor-ping-active');
        // Force reflow
        void pingRef.current.offsetWidth;
        pingRef.current.classList.add('dm-cursor-ping-active');
      }
    }, 2000);

    return () => {
      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
    };
  }, [isTouchDevice, prefersReduced, state]);

  // Don't render on touch devices or reduced motion
  if (isTouchDevice || prefersReduced) return null;

  const cursorClasses = [
    'dm-custom-cursor',
    `dm-cursor-state-${state}`,
    isVisible ? 'dm-cursor-visible' : 'dm-cursor-hidden',
  ].join(' ');

  return (
    <div
      ref={cursorRef}
      className={cursorClasses}
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        zIndex: 9999,
        pointerEvents: 'none',
        willChange: 'transform',
      }}
    >
      {/* Crosshair */}
      <div className="dm-cursor-crosshair">
        <span className="dm-cursor-line dm-cursor-line-h" />
        <span className="dm-cursor-line dm-cursor-line-v" />
        <span className="dm-cursor-dot" />
      </div>

      {/* Scanning Reticle (visible on link/button hover) */}
      <div className="dm-cursor-reticle">
        <span className="dm-cursor-arc dm-cursor-arc-1" />
        <span className="dm-cursor-arc dm-cursor-arc-2" />
        <span className="dm-cursor-arc dm-cursor-arc-3" />
        <span className="dm-cursor-arc dm-cursor-arc-4" />
      </div>

      {/* Filled-button ring — thick dark circle, replaces reticle on amber buttons */}
      <div className="dm-cursor-btn-ring" />

      {/* LOCK text (visible on button hover) */}
      <div className="dm-cursor-lock-text">LOCK</div>

      {/* Radar ping ring */}
      <div ref={pingRef} className="dm-cursor-ping" />
    </div>
  );
}
