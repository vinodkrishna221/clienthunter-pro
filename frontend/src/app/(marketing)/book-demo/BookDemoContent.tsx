'use client';

import { useState } from 'react';
import { InlineWidget } from 'react-calendly';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { CALENDLY_CONFIG } from '@/lib/calendly';
import { Radar, PhoneCall, LayoutDashboard, KeyRound, ArrowLeft, ArrowRight } from 'lucide-react';
import './book-demo.css';

/**
 * BookDemoContent — Client component with the Calendly embed.
 *
 * Option 1: Centered Immersive Stack Layout
 * - Stacks all elements vertically in a clean centered flow.
 * - Shows premium Choice Cards side-by-side.
 * - Below choice cards, displays a 2x2 grid of glassmorphic feature highlight cards.
 * - When demo is selected, renders a centered, wide glassmorphic scheduler panel.
 */
export function BookDemoContent() {
  const [selectedDemo, setSelectedDemo] = useState<'quick' | 'full' | null>(null);

  return (
    <div className="dm-scene-dark min-h-screen flex flex-col relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="dm-book-demo-ambient" aria-hidden="true" />

      <Navbar />

      <main className="flex-1 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 pt-28 pb-20 z-10 w-full">
        <div className="dm-book-demo-stack dm-book-demo-animate-in">
          {/* ── Center Header Section ── */}
          <div className="dm-book-demo-header">
            {/* Eyebrow */}
            <div className="dm-book-demo-eyebrow">
              <span className="dm-book-demo-eyebrow-dot" aria-hidden="true" />
              Schedule a Demo
            </div>

            {/* Headline */}
            <h1 className="dm-book-demo-headline">
              See ClientHunter Pro <span className="dm-gradient-text">in Action</span>
            </h1>

            {/* Description */}
            <p className="dm-book-demo-lead">
              Choose a quick 15-minute overview or a full 30-minute walkthrough.
              We&apos;ll tailor the demo to your business.
            </p>
          </div>

          {/* ── Main Dynamic Area ── */}
          {selectedDemo === null ? (
            <div className="dm-selection-view dm-book-demo-animate-in-delay-1">
              {/* Choice Cards Grid */}
              <div className="dm-demo-cards-grid">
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
                    <ArrowRight className="dm-demo-card-arrow-icon" size={16} />
                  </div>
                </button>

                {/* Card 2: Product Walkthrough */}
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
                    <ArrowRight className="dm-demo-card-arrow-icon dm-arrow-coral" size={16} />
                  </div>
                </button>
              </div>

              {/* Centered Feature Cards Grid */}
              <div className="dm-feature-grid-section">
                <h2 className="dm-feature-grid-title">What we will cover in the demo</h2>
                <div className="dm-feature-cards-grid">
                  <div className="dm-feature-card">
                    <div className="dm-feature-card-icon-wrapper">
                      <Radar className="dm-feature-icon" size={20} />
                    </div>
                    <div className="dm-feature-card-text">
                      <h4 className="dm-feature-card-title">AI Lead Discovery</h4>
                      <p className="dm-feature-card-desc">
                        Watch the radar scan live and surface qualified prospects in real time.
                      </p>
                    </div>
                  </div>

                  <div className="dm-feature-card">
                    <div className="dm-feature-card-icon-wrapper">
                      <PhoneCall className="dm-feature-icon" size={20} />
                    </div>
                    <div className="dm-feature-card-text">
                      <h4 className="dm-feature-card-title">Voice Outreach Engine</h4>
                      <p className="dm-feature-card-desc">
                        Hear our AI agent make a sample call and handle complex objections.
                      </p>
                    </div>
                  </div>

                  <div className="dm-feature-card">
                    <div className="dm-feature-card-icon-wrapper">
                      <LayoutDashboard className="dm-feature-icon" size={20} />
                    </div>
                    <div className="dm-feature-card-text">
                      <h4 className="dm-feature-card-title">Pipeline Dashboard</h4>
                      <p className="dm-feature-card-desc">
                        See how leads flow from discovery to qualification to booked meeting.
                      </p>
                    </div>
                  </div>

                  <div className="dm-feature-card">
                    <div className="dm-feature-card-icon-wrapper">
                      <KeyRound className="dm-feature-icon" size={20} />
                    </div>
                    <div className="dm-feature-card-text">
                      <h4 className="dm-feature-card-title">BYOK Privacy Model</h4>
                      <p className="dm-feature-card-desc">
                        Learn how your API keys stay encrypted and under your control.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Social Proof and Trust */}
              <div className="dm-selection-footer-indicators">
                <div className="dm-social-proof-pill">
                  <span className="dm-social-number">200+</span>
                  <span className="dm-social-label">Agency owners on the waitlist</span>
                </div>
                <div className="dm-trust-indicators-row">
                  <div className="dm-trust-item">
                    <GoogleMeetIcon />
                    <span>Google Meet</span>
                  </div>
                  <div className="dm-trust-item">
                    <ClockIcon />
                    <span>15 or 30 min</span>
                  </div>
                  <div className="dm-trust-item">
                    <CheckIcon />
                    <span>Free &bull; No obligation</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="dm-booking-view dm-book-demo-animate-in-delay-1">
              {/* Calendly Widget Container */}
              <div className="dm-calendly-panel">
                <div className="dm-calendly-header-row">
                  <button
                    onClick={() => setSelectedDemo(null)}
                    className="dm-calendly-back-btn"
                  >
                    <ArrowLeft size={16} />
                    <span>Back to options</span>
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

              {/* Trust Indicators (Scheduling State) */}
              <div className="dm-booking-footer-indicators">
                <div className="dm-trust-item">
                  <GoogleMeetIcon />
                  <span>Google Meet</span>
                </div>
                <div className="dm-trust-item">
                  <ClockIcon />
                  <span>15 or 30 min</span>
                </div>
                <div className="dm-trust-item">
                  <CheckIcon />
                  <span>Free &bull; No obligation</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

// Inline SVGs matching the trust icons from the original component
function GoogleMeetIcon() {
  return (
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
  );
}

function ClockIcon() {
  return (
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
  );
}

function CheckIcon() {
  return (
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
  );
}
