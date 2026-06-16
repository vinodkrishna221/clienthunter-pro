'use client';

import { InlineWidget } from 'react-calendly';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { CALENDLY_CONFIG } from '@/lib/calendly';
import { Radar, PhoneCall, LayoutDashboard, KeyRound } from 'lucide-react';
import './book-demo.css';

/**
 * BookDemoContent — Client component with the Calendly embed.
 *
 * Direct Landing Stack Layout (Option 1 Redesigned):
 * - Displays the 30-minute walkthrough Calendly widget directly on load.
 * - Restructures the features into a beautiful 2x2 grid below the scheduler.
 * - Prevents double scrollbars by utilizing a taller iframe and clean overflow styling.
 */
export function BookDemoContent() {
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
              Schedule your 30-minute product walkthrough to see how ClientHunter Pro
              automates lead discovery and voice outreach on autopilot.
            </p>
          </div>

          {/* ── Direct Calendly Widget ── */}
          <div className="dm-calendly-panel dm-book-demo-animate-in-delay-1">
            <div className="dm-calendly-header-row">
              <span className="dm-calendly-selected-label">
                Scheduling: Product Walkthrough (30 min)
              </span>
            </div>
            <div className="dm-calendly-widget-wrapper" data-cursor="hidden">
              <InlineWidget
                url={CALENDLY_CONFIG.PRODUCT_DEMO_URL}
                styles={{ height: '950px', width: '100%' }}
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

          {/* ── Centered Feature Cards Grid (Visible below Calendly) ── */}
          <div className="dm-feature-grid-section dm-book-demo-animate-in-delay-1">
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

          {/* ── Bottom Social Proof and Trust ── */}
          <div className="dm-selection-footer-indicators dm-book-demo-animate-in-delay-1">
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
                <span>30 min deep-dive</span>
              </div>
              <div className="dm-trust-item">
                <CheckIcon />
                <span>Free &bull; No obligation</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

// Inline SVGs matching the trust icons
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
