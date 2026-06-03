import type { Metadata } from 'next';
import { Syne, Karla } from 'next/font/google';
import './landing.css';
import { LenisProvider } from './components/LenisProvider';
import { CustomCursor } from './components/CustomCursor';

const syne = Syne({
  weight: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
  variable: '--font-dm-display',
  display: 'swap',
});

const karla = Karla({
  weight: ['300', '400', '500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-dm-body',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'ClientHunter Pro — AI-Powered Lead Generation for Freelancers',
  description:
    'Stop cold-emailing. ClientHunter Pro discovers, qualifies, and calls your leads on autopilot. AI lead discovery + voice outreach running 24/7.',
  keywords: [
    'lead generation',
    'AI sales automation',
    'freelancer clients',
    'voice AI',
    'client acquisition',
  ],
  openGraph: {
    title: 'ClientHunter Pro — Your Clients Are Already Looking For You',
    description:
      'AI-powered lead discovery, qualification, and voice outreach on autopilot.',
    type: 'website',
    url: 'https://clienthunterpro.com',
    siteName: 'ClientHunter Pro',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ClientHunter Pro — Stop Hunting. Start Attracting.',
    description:
      'AI that finds, qualifies, and calls your leads while you sleep.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

interface MarketingLayoutProps {
  children: React.ReactNode;
}

export default function MarketingLayout({ children }: MarketingLayoutProps) {
  return (
    <div className={`dm-landing dm-noise ${syne.variable} ${karla.variable}`}>
      {/* Skip-to-content link — first focusable element */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only"
        style={{
          position: 'fixed',
          top: '1rem',
          left: '1rem',
          zIndex: 9999,
          fontFamily: 'var(--dm-font-body)',
          background: 'var(--dm-accent-amber)',
          color: 'var(--dm-bg)',
          padding: '0.75rem 1.5rem',
          borderRadius: '9999px',
          fontWeight: 700,
          textDecoration: 'none',
        }}
      >
        Skip to main content
      </a>
      <LenisProvider>
        <CustomCursor />
        {children}
      </LenisProvider>
    </div>
  );
}
