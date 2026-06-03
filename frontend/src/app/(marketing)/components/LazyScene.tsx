'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * LazyScene — IntersectionObserver wrapper for below-fold scene lazy rendering.
 *
 * Only mounts children once the wrapper is within `rootMargin` of the viewport.
 * Uses a placeholder `minHeight: 100vh` to prevent layout shift before mounting.
 *
 * Phase 5 — Performance Hardening (Area 2c)
 */

interface LazySceneProps {
  children: React.ReactNode;
  rootMargin?: string;
}

export function LazyScene({ children, rootMargin = '300px' }: LazySceneProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry && entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );

    observer.observe(el);

    return () => observer.disconnect();
  }, [rootMargin]);

  return (
    <div ref={ref} style={{ minHeight: visible ? undefined : '100vh' }}>
      {visible ? children : null}
    </div>
  );
}
