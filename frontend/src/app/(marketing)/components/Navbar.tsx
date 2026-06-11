'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const navLinks = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Pricing', href: '#pricing' },
];

/**
 * Navbar — Fixed morphing navigation bar
 *
 * Scroll morphing via GSAP ScrollTrigger:
 * - scrollY < 100: Transparent, 80px height
 * - scrollY >= 100: Glassmorphic compact, 60px height, blur backdrop
 */
export function Navbar() {
  const headerRef = useRef<HTMLElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const header = headerRef.current;
    const logo = logoRef.current;
    if (!header || !logo) return;

    // Phase 5: Skip scroll morph animation if prefers-reduced-motion
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      return;
    }

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: document.body,
        start: 'top -100',
        end: 'max',
        onEnter: () => {
          gsap.to(header, {
            backgroundColor: 'transparent',
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            height: 'var(--dm-nav-height-compact)',
            duration: 0.3,
            ease: 'power2.inOut',
          });
          gsap.to(logo, {
            scale: 0.9,
            duration: 0.3,
            ease: 'power2.inOut',
          });
        },
        onLeaveBack: () => {
          gsap.to(header, {
            backgroundColor: 'transparent',
            backdropFilter: 'blur(0px)',
            borderBottom: '1px solid rgba(255, 255, 255, 0)',
            height: 'var(--dm-nav-height)',
            duration: 0.3,
            ease: 'power2.inOut',
          });
          gsap.to(logo, {
            scale: 1,
            duration: 0.3,
            ease: 'power2.inOut',
          });
        },
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <header
      ref={headerRef}
      className="fixed top-0 left-0 right-0 z-50"
      style={{
        height: 'var(--dm-nav-height)',
        transition: 'background 0.3s var(--dm-ease-out)',
      }}
    >
      <nav
        className="mx-auto flex items-center justify-between px-6 lg:px-12 h-full"
        style={{ maxWidth: 'var(--dm-max-width)' }}
        role="navigation"
        aria-label="Main navigation"
      >
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group" aria-label="ClientHunter Pro Home">
          {/* Radar arc icon */}
          <div
            ref={logoRef}
            className="relative flex items-center justify-center"
            style={{ width: 36, height: 36, willChange: 'transform' }}
          >
            <svg
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-9 h-9"
              aria-hidden="true"
            >
              {/* Outer arc */}
              <path
                d="M18 4 A14 14 0 0 1 32 18"
                stroke="var(--dm-accent-amber)"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
                opacity="0.7"
              />
              {/* Middle arc */}
              <path
                d="M18 9 A9 9 0 0 1 27 18"
                stroke="var(--dm-accent-coral)"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
                opacity="0.8"
              />
              {/* Center dot with glow */}
              <circle
                cx="18"
                cy="18"
                r="3"
                fill="var(--dm-accent-amber)"
              />
              <circle
                cx="18"
                cy="18"
                r="3"
                fill="var(--dm-accent-amber)"
                style={{
                  animation: 'dm-pulse-soft 2s infinite',
                  transformOrigin: '18px 18px'
                }}
              />
            </svg>
          </div>

          <div className="flex items-baseline gap-0.5">
            <span
              className="text-lg font-bold tracking-tight"
              style={{
                fontFamily: 'var(--dm-font-display)',
                color: 'var(--dm-text-primary)',
              }}
            >
              ClientHunter
            </span>
            <span
              className="text-lg font-bold tracking-tight"
              style={{
                fontFamily: 'var(--dm-font-display)',
                color: 'var(--dm-accent-coral)',
              }}
            >
              Pro
            </span>
          </div>
        </Link>

        {/* Nav Links — hidden on mobile */}
        <ul className="hidden md:flex items-center gap-10">
          {navLinks.map((link) => (
            <li key={link.href} className="relative group">
              <a
                href={link.href}
                className="transition-colors duration-300 relative inline-block pb-1"
                style={{
                  fontFamily: 'var(--dm-font-body)',
                  fontSize: 'var(--dm-text-sm)',
                  fontWeight: 400,
                  letterSpacing: '0.08em',
                  color: 'rgba(255, 255, 255, 0.65)',
                }}
                onMouseEnter={(e) => {
                  (e.target as HTMLElement).style.color = '#fff';
                }}
                onMouseLeave={(e) => {
                  (e.target as HTMLElement).style.color = 'rgba(255, 255, 255, 0.65)';
                }}
              >
                {link.label}
                {/* Subtle underline slide-in */}
                <span 
                  className="absolute bottom-0 left-0 w-full h-[1px] bg-white transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left"
                  aria-hidden="true"
                />
              </a>
            </li>
          ))}
        </ul>

        {/* CTA Button */}
        <a
          href="#book-demo"
          className="hidden md:inline-flex items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold transition-all duration-300 relative overflow-hidden group"
          style={{
            fontFamily: 'var(--dm-font-display)',
            fontSize: 'var(--dm-text-xs)',
            background: 'var(--dm-accent-amber)',
            color: 'var(--dm-bg)',
            boxShadow: '0 0 20px rgba(255, 229, 102, 0.4)',
            letterSpacing: '0.02em',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.boxShadow = '0 0 30px rgba(255, 229, 102, 0.6)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.boxShadow = '0 0 20px rgba(255, 229, 102, 0.4)';
          }}
        >
          {/* Shimmer sweep */}
          <span 
            className="absolute inset-0 z-0 bg-gradient-to-r from-transparent via-[rgba(255,255,255,0.4)] to-transparent translate-x-[-150%] skew-x-[-20deg] group-hover:animate-[dm-shimmer-sweep_1.5s_ease-in-out_infinite]"
            aria-hidden="true"
          />
          <span className="relative z-10">Book a Demo →</span>
        </a>

        {/* Mobile menu button */}
        <button
          className="md:hidden flex flex-col gap-1.5 p-2"
          aria-label="Open navigation menu"
          style={{ color: 'var(--dm-text-primary)' }}
        >
          <span className="block w-5 h-0.5 rounded-full" style={{ background: 'var(--dm-text-primary)' }} aria-hidden="true" />
          <span className="block w-5 h-0.5 rounded-full" style={{ background: 'var(--dm-text-primary)' }} aria-hidden="true" />
          <span className="block w-3 h-0.5 rounded-full" style={{ background: 'var(--dm-accent-amber)' }} aria-hidden="true" />
        </button>
      </nav>
    </header>
  );
}
