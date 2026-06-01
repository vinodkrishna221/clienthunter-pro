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

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: document.body,
        start: 'top -100',
        end: 'max',
        onEnter: () => {
          header.classList.add('dm-nav-glass');
          gsap.to(header, {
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
          header.classList.remove('dm-nav-glass');
          gsap.to(header, {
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
              {/* Center dot */}
              <circle
                cx="18"
                cy="18"
                r="3"
                fill="var(--dm-accent-amber)"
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
        <ul className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="transition-colors duration-200"
                style={{
                  fontFamily: 'var(--dm-font-body)',
                  fontSize: 'var(--dm-text-sm)',
                  color: 'var(--dm-text-muted)',
                }}
                onMouseEnter={(e) => {
                  (e.target as HTMLElement).style.color = 'var(--dm-text-primary)';
                }}
                onMouseLeave={(e) => {
                  (e.target as HTMLElement).style.color = 'var(--dm-text-muted)';
                }}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        {/* CTA Button */}
        <a
          href="#book-demo"
          className="hidden md:inline-flex items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold transition-all duration-300"
          style={{
            fontFamily: 'var(--dm-font-display)',
            fontSize: 'var(--dm-text-xs)',
            background: 'var(--dm-gradient-primary)',
            color: 'var(--dm-bg)',
            boxShadow: 'var(--dm-shadow-glow-amber)',
            letterSpacing: '0.02em',
          }}
          onMouseEnter={(e) => {
            (e.target as HTMLElement).style.transform = 'scale(1.05)';
            (e.target as HTMLElement).style.boxShadow = '0 0 48px oklch(0.75 0.15 75 / 0.5)';
          }}
          onMouseLeave={(e) => {
            (e.target as HTMLElement).style.transform = 'scale(1)';
            (e.target as HTMLElement).style.boxShadow = 'var(--dm-shadow-glow-amber)';
          }}
        >
          Book a Demo →
        </a>

        {/* Mobile menu button */}
        <button
          className="md:hidden flex flex-col gap-1.5 p-2"
          aria-label="Open navigation menu"
          style={{ color: 'var(--dm-text-primary)' }}
        >
          <span className="block w-5 h-0.5 rounded-full" style={{ background: 'var(--dm-text-primary)' }} />
          <span className="block w-5 h-0.5 rounded-full" style={{ background: 'var(--dm-text-primary)' }} />
          <span className="block w-3 h-0.5 rounded-full" style={{ background: 'var(--dm-accent-amber)' }} />
        </button>
      </nav>
    </header>
  );
}
