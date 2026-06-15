import type { Metadata } from 'next';
import { BookDemoContent } from './BookDemoContent';

export const metadata: Metadata = {
  title: 'Book a Demo | ClientHunter Pro',
  description:
    'Schedule a 15-minute intro or 30-minute product demo to see how ClientHunter Pro discovers, qualifies, and calls your ideal clients on autopilot.',
  openGraph: {
    title: 'Book a Demo — ClientHunter Pro',
    description:
      'See AI-powered lead discovery and voice outreach in action. Schedule your free demo today.',
    type: 'website',
    url: 'https://clienthunterpro.com/book-demo',
    siteName: 'ClientHunter Pro',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Book a Demo — ClientHunter Pro',
    description:
      'See AI-powered lead discovery and voice outreach in action. Schedule your free demo.',
  },
};

/**
 * /book-demo — Server component wrapper for SEO metadata.
 * Renders the client-side BookDemoContent which contains the Calendly embed.
 */
export default function BookDemoPage() {
  return <BookDemoContent />;
}
