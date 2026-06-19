'use client';

import posthog from 'posthog-js';
import { PostHogProvider as PHProvider, usePostHog } from 'posthog-js/react';
import { useEffect } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';

/**
 * PostHogUserIdentifier — links PostHog events to the authenticated user.
 * Must be rendered inside the PostHogProvider tree AND inside AuthProvider.
 *
 * It is placed in the dashboard layout which has both contexts available.
 */
function PostHogUserIdentifier() {
  const { user, profile } = useAuth();
  const ph = usePostHog();

  useEffect(() => {
    if (!ph) return;

    if (user) {
      ph.identify(user.id, {
        email: user.email,
        name: profile?.full_name,
        status: profile?.status,
      });
    } else {
      ph.reset();
    }
  }, [user, profile, ph]);

  return null;
}

/**
 * PostHogProvider — dashboard-level wrapper that:
 *  1. Provides a PHProvider context (re-uses the shared posthog instance from PHProvider.tsx)
 *  2. Identifies the logged-in user via PostHogUserIdentifier
 *
 * Place inside AuthProvider so PostHogUserIdentifier can access useAuth().
 *
 * Event capture anywhere in the app:
 *   import posthog from 'posthog-js';
 *   posthog.capture('pipeline_started', { location, businessType });
 */
export function PostHogProvider({ children }: { children: React.ReactNode }) {
  return (
    <PHProvider client={posthog}>
      <PostHogUserIdentifier />
      {children}
    </PHProvider>
  );
}

export { posthog };
