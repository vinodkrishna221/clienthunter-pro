'use client';

import { useEffect, useRef, useId } from 'react';

interface GridBackgroundProps {
  className?: string;
  gridSize?: string;
  opacity?: number;
  maskRadius?: string;
}

export function GridBackground({
  className = '',
  gridSize = '48px 48px',
  opacity = 0.05,
  maskRadius = '400px'
}: GridBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const filterId = useId().replace(/:/g, ''); // Generate valid CSS ID

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const container = containerRef.current;
      if (!container) return;
      
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      container.style.setProperty('--mouse-x', `${x}px`);
      container.style.setProperty('--mouse-y', `${y}px`);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none absolute inset-0 select-none overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {/* SVG Filter Definition for Liquid/Electromagnetic Grid */}
      <svg width="0" height="0" className="absolute pointer-events-none">
        <filter id={`liquidGrid-${filterId}`} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence 
            type="fractalNoise" 
            baseFrequency="0.015 0.02" 
            numOctaves="2" 
            result="noise" 
            seed="1"
          >
            <animate 
              attributeName="baseFrequency" 
              dur="20s" 
              values="0.015 0.02;0.02 0.015;0.015 0.02" 
              repeatCount="indefinite" 
            />
          </feTurbulence>
          <feDisplacementMap 
            in="SourceGraphic" 
            in2="noise" 
            scale="15" 
            xChannelSelector="R" 
            yChannelSelector="G" 
          />
        </filter>
      </svg>

      {/* Grid Pattern with Mouse-Tracking Mask */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, ${opacity}) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, ${opacity}) 1px, transparent 1px)
          `,
          backgroundSize: gridSize,
          maskImage: `radial-gradient(${maskRadius} circle at var(--mouse-x, 50%) var(--mouse-y, 50%), black 10%, transparent 100%)`,
          WebkitMaskImage: `radial-gradient(${maskRadius} circle at var(--mouse-x, 50%) var(--mouse-y, 50%), black 10%, transparent 100%)`,
          filter: `url(#liquidGrid-${filterId})`,
        }}
      />
    </div>
  );
}
