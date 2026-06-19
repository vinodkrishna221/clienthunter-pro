'use client';

import posthog from 'posthog-js';
import { PostHogProvider } from 'posthog-js/react';
import { useEffect } from 'react';

/**
 * PHProvider — root-level PostHog wrapper.
 *
 * Lives in the root layout so PostHog is available everywhere.
 * User identification (linking events to user ID + email) is handled
 * by PostHogUserIdentifier inside PostHogProvider.tsx, which is placed
 * in the dashboard layout where the AuthProvider context is available.
 */
export function PHProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    const host = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com';

    if (!key) {
      // Not configured — analytics silently disabled
      return;
    }

    posthog.init(key, {
      api_host: host,
      capture_pageview: 'history_change',
      autocapture: false,
      persistence: 'localStorage+cookie',
      respect_dnt: true,
    });
  }, []);

  return <PostHogProvider client={posthog}>{children}</PostHogProvider>;
}

export { posthog };
