'use client';

import { useRef, useCallback, useEffect, type MouseEvent as ReactMouseEvent } from 'react';
import { gsap } from 'gsap';

/**
 * MagneticButton — Reusable magnetic hover button
 *
 * Subtly follows mouse within ~100px tolerance radius.
 * transform: translate(dx, dy) capped at ±15px.
 * Springs back on mouse leave via GSAP spring.
 * Two variants: filled (gradient bg) and outlined (border only).
 */

interface MagneticButtonProps {
  children: React.ReactNode;
  variant?: 'filled' | 'outlined';
  href?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
  className?: string;
  id?: string;
  ariaLabel?: string;
}

export function MagneticButton({
  children,
  variant = 'filled',
  href,
  onClick,
  className = '',
  id,
  ariaLabel,
}: MagneticButtonProps) {
  const buttonRef = useRef<HTMLAnchorElement & HTMLButtonElement>(null);
  const contentRef = useRef<HTMLSpanElement>(null);

  // Phase 5: Disable magnetic effect on touch devices
  const isTouchDevice = useRef(false);
  useEffect(() => {
    isTouchDevice.current = window.matchMedia('(pointer: coarse)').matches;
  }, []);

  const MAGNETIC_RADIUS = 100; // px
  const MAX_OFFSET = 15; // px

  const handleMouseMove = useCallback(
    (e: ReactMouseEvent) => {
      if (isTouchDevice.current) return;
      const el = buttonRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < MAGNETIC_RADIUS) {
        const factor = (1 - distance / MAGNETIC_RADIUS) * MAX_OFFSET;
        const angle = Math.atan2(dy, dx);
        const moveX = Math.cos(angle) * factor;
        const moveY = Math.sin(angle) * factor;

        gsap.to(el, {
          x: moveX,
          y: moveY,
          duration: 0.3,
          ease: 'power2.out',
        });

        // Move inner content slightly more for parallax feel
        if (contentRef.current) {
          gsap.to(contentRef.current, {
            x: moveX * 0.3,
            y: moveY * 0.3,
            duration: 0.3,
            ease: 'power2.out',
          });
        }
      }
    },
    [],
  );

  const handleMouseLeave = useCallback(() => {
    if (isTouchDevice.current) return;
    const el = buttonRef.current;
    if (!el) return;

    gsap.to(el, {
      x: 0,
      y: 0,
      duration: 0.6,
      ease: 'elastic.out(1, 0.4)',
    });

    if (contentRef.current) {
      gsap.to(contentRef.current, {
        x: 0,
        y: 0,
        duration: 0.6,
        ease: 'elastic.out(1, 0.4)',
      });
    }
  }, []);

  const baseStyles: React.CSSProperties = {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    borderRadius: '9999px',
    fontFamily: 'var(--dm-font-display)',
    fontSize: 'var(--dm-text-sm)',
    fontWeight: 600,
    letterSpacing: '0.02em',
    textDecoration: 'none',
    cursor: 'pointer',
    transition: 'background 0.3s var(--dm-ease-out), color 0.3s var(--dm-ease-out), border 0.3s var(--dm-ease-out), box-shadow 0.3s var(--dm-ease-out)',
    willChange: 'transform',
  };

  const variantStyles: Record<string, React.CSSProperties> = {
    filled: {
      ...baseStyles,
      padding: '0.875rem 2rem',
      background: 'var(--dm-gradient-primary)',
      color: 'var(--dm-bg)',
      boxShadow: 'var(--dm-shadow-glow-amber)',
    },
    outlined: {
      ...baseStyles,
      padding: 'calc(0.875rem - 1px) calc(2rem - 1px)',
      background: 'transparent',
      color: 'var(--dm-text-primary)',
      border: '1px solid var(--dm-text-primary)',
      boxShadow: 'none',
    },
  };

  const props = {
    ref: buttonRef,
    className: `dm-magnetic-btn dm-magnetic-btn-${variant} ${className}`,
    style: variantStyles[variant],
    onMouseMove: handleMouseMove,
    onMouseLeave: handleMouseLeave,
    'data-cursor': variant === 'filled' ? 'button-filled' : 'button',
    id,
    'aria-label': ariaLabel,
  };

  const inner = (
    <span ref={contentRef} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
      {children}
    </span>
  );

  if (href) {
    return (
      <a {...props} href={href} onClick={onClick}>
        {inner}
      </a>
    );
  }

  return (
    <button {...props} type="button" onClick={onClick}>
      {inner}
    </button>
  );
}
