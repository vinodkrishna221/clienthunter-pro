import type { Metadata } from 'next';
import { ShieldAlert } from 'lucide-react';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Account Suspended — ClientHunter Pro',
  robots: { index: false, follow: false },
};

export default function SuspendedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      {/* We are in (marketing) layout, so we use Desert Mirage theme: dm-card-glass, etc. */}
      <div className="dm-card-glass max-w-md w-full p-8 text-center space-y-6 relative overflow-hidden">
        
        {/* Warning glow effect */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-[var(--dm-accent-coral)]/20 rounded-full blur-[60px] pointer-events-none" />

        {/* Red warning icon */}
        <div className="mx-auto w-16 h-16 rounded-full bg-[var(--dm-accent-coral)]/10 flex items-center justify-center relative">
          <ShieldAlert className="w-8 h-8 text-[var(--dm-accent-coral)]" />
        </div>

        <div className="space-y-2 relative">
          <h1 className="text-3xl font-bold font-['var(--dm-font-display)'] text-[var(--dm-text-primary)]">
            Account Suspended
          </h1>
          <p className="font-['var(--dm-font-body)'] text-[var(--dm-text-muted)] leading-relaxed">
            Your account has been temporarily suspended. If you believe this is
            an error, please contact our support team.
          </p>
        </div>

        <div className="pt-4 relative flex flex-col gap-3">
          <a
            href="mailto:support@clienthunterpro.com"
            className="inline-flex items-center justify-center w-full px-6 py-3 bg-[var(--dm-accent-amber)] hover:bg-[var(--dm-accent-amber-hover)] text-[var(--dm-bg)] rounded-xl font-bold font-['var(--dm-font-body)'] transition-colors"
          >
            Contact Support
          </a>
          <Link
            href="/"
            className="inline-flex items-center justify-center w-full px-6 py-3 bg-transparent hover:bg-white/5 border border-white/10 text-[var(--dm-text-secondary)] rounded-xl font-medium font-['var(--dm-font-body)'] transition-colors"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
