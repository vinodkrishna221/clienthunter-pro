'use client';

import { useState } from 'react';
import { InlineWidget } from 'react-calendly';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { CALENDLY_CONFIG } from '@/lib/calendly';
import './book-demo.css';

/**
 * BookDemoContent — Client component with the Calendly embed.
 *
 * Split layout:
 * - Left (40%): Persuasive copy, feature bullets, social proof, trust indicators
 * - Right (60%): Interactive demo duration selector that shows Calendly after choosing
 *
 * react-calendly requires browser APIs, hence 'use client'.
 */
export function BookDemoContent() {
  const [selectedDemo, setSelectedDemo] = useState<'quick' | 'full' | null>(null);

  return (
    <div className="dm-scene-dark min-h-screen flex flex-col relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="dm-book-demo-ambient" aria-hidden="true" />

      <Navbar />

      <main className="flex-1 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-12 pt-28 pb-20 z-10">
        <div className="dm-book-demo-grid">
          {/* ── Left Column: Persuasive Copy ── */}
          <div className="dm-book-demo-copy dm-book-demo-animate-in">
            {/* Eyebrow */}
            <div className="dm-book-demo-eyebrow">
              <span className="dm-book-demo-eyebrow-dot" aria-hidden="true" />
              Schedule a Demo
            </div>

            {/* Headline */}
            <h1 className="dm-book-demo-headline">
              See ClientHunter Pro{' '}
              <span className="dm-gradient-text">in Action</span>
            </h1>

            {/* Description */}
            <p
              style={{
                fontFamily: 'var(--dm-font-body)',
                fontSize: 'var(--dm-text-base)',
                color: 'var(--dm-text-muted)',
                lineHeight: 1.7,
              }}
            >
              Choose a quick 15-minute overview or a full 30-minute walkthrough.
              We&apos;ll tailor the demo to your business.
            </p>

            {/* Feature bullets */}
            <ul className="dm-book-demo-features dm-book-demo-animate-in-delay-1">
              <li className="dm-book-demo-feature-item">
                <span className="dm-book-demo-feature-icon" aria-hidden="true" />
                <span>
                  <strong style={{ color: 'var(--dm-text-primary)' }}>
                    AI Lead Discovery
                  </strong>{' '}
                  — Watch the radar scan live and surface qualified prospects in
                  real time
                </span>
              </li>
              <li className="dm-book-demo-feature-item">
                <span className="dm-book-demo-feature-icon" aria-hidden="true" />
                <span>
                  <strong style={{ color: 'var(--dm-text-primary)' }}>
                    Voice Outreach Engine
                  </strong>{' '}
                  — Hear our AI agent make a sample call and handle objections
                </span>
              </li>
              <li className="dm-book-demo-feature-item">
                <span className="dm-book-demo-feature-icon" aria-hidden="true" />
                <span>
                  <strong style={{ color: 'var(--dm-text-primary)' }}>
                    Pipeline Dashboard
                  </strong>{' '}
                  — See how leads flow from discovery → qualification → booked
                  meeting
                </span>
              </li>
              <li className="dm-book-demo-feature-item">
                <span className="dm-book-demo-feature-icon" aria-hidden="true" />
                <span>
                  <strong style={{ color: 'var(--dm-text-primary)' }}>
                    BYOK Privacy Model
                  </strong>{' '}
                  — Learn how your API keys stay encrypted and under your control
                </span>
              </li>
            </ul>

            {/* Social proof */}
            <div className="dm-book-demo-social-proof dm-book-demo-animate-in-delay-2">
              <span className="dm-book-demo-social-number">200+</span>
              <span className="dm-book-demo-social-label">
                Agency owners already
                <br />
                on the waitlist
              </span>
            </div>

            {/* Trust indicators */}
            <div className="dm-book-demo-trust dm-book-demo-animate-in-delay-2">
              <div className="dm-book-demo-trust-item">
                <svg
                  className="dm-book-demo-trust-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M15 10l-4 4l6 6l4-16l-18 7l4 2l2 6l3-4" />
                </svg>
                Google Meet
              </div>
              <div className="dm-book-demo-trust-item">
                <svg
                  className="dm-book-demo-trust-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" />
                </svg>
                15 or 30 min
              </div>
              <div className="dm-book-demo-trust-item">
                <svg
                  className="dm-book-demo-trust-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                Free &bull; No obligation
              </div>
            </div>
          </div>

          {/* ── Right Column: Selector or Calendly Widget ── */}
          <div className="dm-book-demo-widget dm-book-demo-animate-in-delay-1">
            {selectedDemo === null ? (
              <div className="dm-demo-selector">
                <h2 className="dm-demo-selector-headline">Choose Demo Type</h2>
                <p className="dm-demo-selector-sub">Select a duration to see available times</p>
                
                <div className="dm-demo-cards-container">
                  {/* Card 1: Quick Intro */}
                  <button 
                    onClick={() => setSelectedDemo('quick')} 
                    className="dm-demo-card group"
                  >
                    <div className="dm-demo-card-glow" />
                    <div className="dm-demo-card-header">
                      <span className="dm-demo-card-badge">15 MIN</span>
                      <span className="dm-demo-card-platform">Google Meet</span>
                    </div>
                    <h3 className="dm-demo-card-title">Quick Intro</h3>
                    <p className="dm-demo-card-desc">
                      Perfect for a fast high-level overview. We will show you the live radar scanning and key pipeline capabilities.
                    </p>
                    <div className="dm-demo-card-action">
                      <span>Schedule Intro</span>
                      <span className="dm-demo-card-arrow">→</span>
                    </div>
                  </button>

                  {/* Card 2: Full Walkthrough */}
                  <button 
                    onClick={() => setSelectedDemo('full')} 
                    className="dm-demo-card group"
                  >
                    <div className="dm-demo-card-glow dm-glow-coral" />
                    <div className="dm-demo-card-header">
                      <span className="dm-demo-card-badge dm-badge-coral">30 MIN</span>
                      <span className="dm-demo-card-platform">Google Meet</span>
                    </div>
                    <h3 className="dm-demo-card-title">Product Walkthrough</h3>
                    <p className="dm-demo-card-desc">
                      A deep-dive walkthrough tailored to your agency. We will cover the AI voice engine, BYOK configuration, and live campaigns.
                    </p>
                    <div className="dm-demo-card-action">
                      <span>Schedule Walkthrough</span>
                      <span className="dm-demo-card-arrow">→</span>
                    </div>
                  </button>
                </div>
              </div>
            ) : (
              <div className="dm-calendly-container">
                <div className="dm-calendly-header">
                  <button 
                    onClick={() => setSelectedDemo(null)} 
                    className="dm-calendly-back-btn"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                      <line x1="19" y1="12" x2="5" y2="12"></line>
                      <polyline points="12 19 5 12 12 5"></polyline>
                    </svg>
                    Back to options
                  </button>
                  <span className="dm-calendly-selected-label">
                    Scheduling: {selectedDemo === 'quick' ? 'Quick Intro (15 min)' : 'Product Walkthrough (30 min)'}
                  </span>
                </div>
                <div className="dm-calendly-widget-wrapper" data-cursor="hidden">
                  <InlineWidget
                    url={selectedDemo === 'quick' ? CALENDLY_CONFIG.QUICK_INTRO_URL : CALENDLY_CONFIG.PRODUCT_DEMO_URL}
                    styles={{ height: '700px', width: '100%' }}
                    pageSettings={{
                      backgroundColor: CALENDLY_CONFIG.WIDGET_COLORS.backgroundColor,
                      textColor: CALENDLY_CONFIG.WIDGET_COLORS.textColor,
                      primaryColor: CALENDLY_CONFIG.WIDGET_COLORS.primaryColor,
                      hideEventTypeDetails: true,
                      hideLandingPageDetails: true,
                      hideGdprBanner: true,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
