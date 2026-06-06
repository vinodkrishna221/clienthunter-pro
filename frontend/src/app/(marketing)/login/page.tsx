'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createAdminBrowserClient } from '@/lib/admin-supabase-browser';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMessage('');

    const supabase = createAdminBrowserClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setStatus('error');
      setErrorMessage(error.message);
      return;
    }

    if (data.user) {
      // Check user status
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('status')
        .eq('user_id', data.user.id)
        .single();

      if (profile?.status === 'suspended') {
        router.push('/suspended');
      } else {
        router.push('/dashboard');
      }
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative z-10">
      <div className="dm-card-glass max-w-md w-full p-8 space-y-8">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-bold font-['var(--dm-font-display)'] text-[var(--dm-text-primary)]">
            Welcome Back
          </h1>
          <p className="font-['var(--dm-font-body)'] text-[var(--dm-text-muted)]">
            Log in to your ClientHunter Pro dashboard
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          {status === 'error' && (
            <div className="p-4 rounded-xl bg-[var(--dm-accent-coral)]/10 border border-[var(--dm-accent-coral)]/20 text-[var(--dm-accent-coral)] font-['var(--dm-font-body)'] text-sm text-center">
              {errorMessage}
            </div>
          )}

          <div className="space-y-2">
            <label
              htmlFor="email"
              className="block font-['var(--dm-font-body)'] text-sm font-medium text-[var(--dm-text-secondary)]"
            >
              Email Address
            </label>
            <input
              id="email"
              type="email"
              placeholder="you@agency.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 bg-[oklch(0.12_0.02_65/0.8)] border border-[var(--dm-border)] rounded-xl text-[var(--dm-text-primary)] font-['var(--dm-font-body)'] placeholder:text-[var(--dm-text-muted)] focus:outline-none focus:border-[var(--dm-accent-amber)] transition-colors"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="password"
              className="block font-['var(--dm-font-body)'] text-sm font-medium text-[var(--dm-text-secondary)]"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 bg-[oklch(0.12_0.02_65/0.8)] border border-[var(--dm-border)] rounded-xl text-[var(--dm-text-primary)] font-['var(--dm-font-body)'] placeholder:text-[var(--dm-text-muted)] focus:outline-none focus:border-[var(--dm-accent-amber)] transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={status === 'loading'}
            className="w-full py-4 bg-[var(--dm-accent-amber)] hover:bg-[var(--dm-accent-amber-hover)] text-[var(--dm-bg)] rounded-xl font-bold font-['var(--dm-font-body)'] transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {status === 'loading' ? (
              <div className="w-5 h-5 border-2 border-[var(--dm-bg)]/30 border-t-[var(--dm-bg)] rounded-full animate-spin" />
            ) : (
              'Sign In →'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
