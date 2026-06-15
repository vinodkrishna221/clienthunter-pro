'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, useScroll, useMotionValueEvent, AnimatePresence } from 'framer-motion';

const navLinks = [
  { label: 'Problem', href: '#problem' },
  { label: 'Pipeline', href: '#architecture' },
  { label: 'Privacy', href: '#privacy' },
];

/**
 * Navbar — Fixed morphing navigation bar using Framer Motion
 *
 * Scroll morphing:
 * - scrollY < 80: Full width rectangular
 * - scrollY >= 80: Floating pill-shaped
 */
export function Navbar() {
  const { scrollY } = useScroll();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [hoveredLink, setHoveredLink] = useState<string | null>(null);

  useMotionValueEvent(scrollY, "change", (latest) => {
    setIsScrolled(latest > 80);
  });

  const springTransition = { type: "spring" as const, stiffness: 120, damping: 22 };

  return (
    <>
      <div className={`fixed left-0 right-0 z-50 flex justify-center transition-all duration-300 pointer-events-none ${isScrolled ? 'top-4' : 'top-0'}`}>
        <motion.nav
          layout
          initial={false}
          animate={{
            borderRadius: isScrolled ? "9999px" : "0px",
            width: isScrolled ? "fit-content" : "100%",
            paddingInline: isScrolled ? "1.5rem" : "3rem",
            boxShadow: isScrolled ? "0 8px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,229,102,0.1)" : "none",
            backgroundColor: isScrolled ? "rgba(10, 10, 10, 0.85)" : "transparent",
            backdropFilter: isScrolled ? "blur(24px)" : "blur(0px)",
            border: isScrolled ? "1px solid rgba(255,229,102,0.15)" : "1px solid rgba(255,255,255,0)",
            height: isScrolled ? "64px" : "80px",
            gap: isScrolled ? "2rem" : "0" // Add gap when fit-content to separate the sections
          }}
          transition={springTransition}
          className="flex items-center justify-between max-w-7xl pointer-events-auto"
          style={{ pointerEvents: "auto" }}
          role="navigation"
          aria-label="Main navigation"
        >
          {/* Left Logo */}
          <div className={`${isScrolled ? 'flex-none' : 'flex-1'} flex justify-start items-center md:pl-0 pl-2`}>
            <Link href="/" className="flex items-center gap-2 group" aria-label="ClientHunter Pro Home">
              <div
                className="relative flex items-center justify-center shrink-0"
                style={{ width: 36, height: 36, willChange: 'transform' }}
              >
                <svg
                  viewBox="0 0 36 36"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-9 h-9"
                  aria-hidden="true"
                >
                  <path
                    d="M18 4 A14 14 0 0 1 32 18"
                    stroke="var(--dm-accent-amber)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.7"
                  />
                  <path
                    d="M18 9 A9 9 0 0 1 27 18"
                    stroke="var(--dm-accent-coral)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.8"
                  />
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

              <AnimatePresence initial={false}>
                {!isScrolled && (
                  <motion.div 
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: "auto", opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                    className="flex items-baseline gap-0.5 overflow-hidden shrink-0"
                  >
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
                  </motion.div>
                )}
              </AnimatePresence>
            </Link>
          </div>

          {/* Center Nav Items */}
          <div 
            className={`${isScrolled ? 'flex' : 'flex-none'} hidden md:flex justify-center items-center gap-2 relative`}
            onMouseLeave={() => setHoveredLink(null)}
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="relative px-4 py-2 transition-colors duration-300 z-10"
                style={{
                  fontFamily: 'var(--dm-font-body)',
                  fontSize: 'var(--dm-text-sm)',
                  fontWeight: 600,
                  letterSpacing: '0.08em',
                  color: hoveredLink === link.href ? 'var(--dm-accent-amber)' : 'rgba(255, 255, 255, 0.85)',
                  whiteSpace: 'nowrap',
                  textShadow: hoveredLink === link.href ? '0 0 12px rgba(245, 158, 11, 0.4)' : 'none'
                }}
                onMouseEnter={() => setHoveredLink(link.href)}
                onClick={(e) => {
                  if (link.href.startsWith('#')) {
                    e.preventDefault();
                    document.getElementById(link.href.substring(1))?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
              >
                {hoveredLink === link.href && (
                  <motion.span
                    layoutId="navbar-hover"
                    className="absolute inset-0 rounded-full -z-10"
                    style={{
                      backgroundColor: 'rgba(245, 158, 11, 0.1)',
                      border: '1px solid rgba(245, 158, 11, 0.2)'
                    }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ type: "spring", stiffness: 350, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </a>
            ))}
          </div>

          {/* Right CTAs & Mobile Toggle */}
          <div className={`${isScrolled ? 'flex-none' : 'flex-1'} flex justify-end items-center gap-4 md:pr-0 pr-2`}>
            <div className="hidden md:flex items-center gap-3">
              {/* Secondary CTA */}
              <motion.a
                href="/login"
                whileHover={{ backgroundColor: "rgba(255,255,255,0.08)" }}
                whileTap={{ scale: 0.95 }}
                className="inline-flex items-center justify-center rounded-full px-5 py-2 text-xs font-semibold border border-white/20 transition-colors"
                style={{
                  fontFamily: 'var(--dm-font-display)',
                  letterSpacing: '0.02em',
                  color: 'var(--dm-text-primary)'
                }}
              >
                Login
              </motion.a>
              
              {/* Primary CTA */}
              <motion.a
                href="/waitlist"
                data-cursor="button-filled"
                whileHover={{ scale: 1.03, boxShadow: "0 0 20px rgba(245, 158, 11, 0.4)" }}
                whileTap={{ scale: 0.95 }}
                onClick={(e) => {
                  const el = document.getElementById('join-waitlist');
                  if (el) {
                    e.preventDefault();
                    el.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="dm-nav-cta inline-flex items-center justify-center rounded-full px-6 py-2 text-xs font-semibold relative overflow-hidden group"
                style={{
                  fontFamily: 'var(--dm-font-display)',
                  letterSpacing: '0.02em',
                }}
              >
                <span 
                  className="absolute inset-0 z-0 bg-gradient-to-r from-transparent via-[rgba(255,255,255,0.4)] to-transparent translate-x-[-150%] skew-x-[-20deg] group-hover:animate-[dm-shimmer-sweep_1.5s_ease-in-out_infinite]"
                  aria-hidden="true"
                />
                <span className="relative z-10">Join Waitlist</span>
              </motion.a>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="flex flex-col gap-1.5 p-2 z-50 md:hidden relative"
              aria-label="Open navigation menu"
            >
              <span className="block w-5 h-0.5 rounded-full" style={{ background: 'var(--dm-text-primary)' }} aria-hidden="true" />
              <span className="block w-5 h-0.5 rounded-full" style={{ background: 'var(--dm-text-primary)' }} aria-hidden="true" />
              <span className="block w-3 h-0.5 rounded-full" style={{ background: 'var(--dm-accent-amber)' }} aria-hidden="true" />
            </button>
          </div>
        </motion.nav>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, x: "100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-xl flex flex-col pt-24 px-6 pb-6"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile menu"
          >
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="absolute top-6 right-6 p-2"
              aria-label="Close menu"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>

            <div className="flex flex-col gap-8 text-xl" style={{ fontFamily: 'var(--dm-font-display)' }}>
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    if (link.href.startsWith('#')) {
                      e.preventDefault();
                      setIsMobileMenuOpen(false);
                      // Slight delay to allow menu to start closing before scrolling
                      setTimeout(() => {
                        document.getElementById(link.href.substring(1))?.scrollIntoView({ behavior: 'smooth' });
                      }, 100);
                    } else {
                      setIsMobileMenuOpen(false);
                    }
                  }}
                  className="text-white hover:text-[var(--dm-accent-amber)] transition-colors"
                >
                  {link.label}
                </a>
              ))}
              
              <hr className="border-white/10 my-4" />
              
              <a
                href="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-white hover:text-[var(--dm-accent-amber)] transition-colors"
              >
                Login
              </a>
              <a
                href="/waitlist"
                onClick={(e) => {
                  const el = document.getElementById('join-waitlist');
                  if (el) {
                    e.preventDefault();
                    setIsMobileMenuOpen(false);
                    setTimeout(() => {
                      el.scrollIntoView({ behavior: 'smooth' });
                    }, 100);
                  } else {
                    setIsMobileMenuOpen(false);
                  }
                }}
                className="text-[var(--dm-accent-amber)] font-bold"
              >
                Join Waitlist →
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
