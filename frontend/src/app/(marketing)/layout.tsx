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
    'Stop cold-emailing. ClientHunter Pro discovers, qualifies, and calls your leads on autopilot.',
  openGraph: {
    title: 'ClientHunter Pro — Your Clients Are Already Looking For You',
    description:
      'AI-powered lead discovery, qualification, and voice outreach on autopilot.',
    type: 'website',
  },
};

interface MarketingLayoutProps {
  children: React.ReactNode;
}

export default function MarketingLayout({ children }: MarketingLayoutProps) {
  return (
    <div className={`dm-landing dm-noise ${syne.variable} ${karla.variable}`}>
      <LenisProvider>
        <CustomCursor />
        {children}
      </LenisProvider>
    </div>
  );
}

