import * as Sentry from '@sentry/nextjs';

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV,

    // Performance Monitoring — 10% of transactions sampled
    // Increase to 1.0 (100%) for debugging, lower for production cost control
    tracesSampleRate: 0.1,

    // Session Replay — capture 10% of sessions, 100% of sessions with errors
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,

    // Filter out noisy errors that aren't actionable
    ignoreErrors: [
      // Browser extension errors
      'top.GLOBALS',
      // Supabase auth errors that are handled by the app
      'AuthSessionMissingError',
      // Network errors (user went offline)
      'NetworkError',
      'Failed to fetch',
      'Load failed',
    ],

    beforeSend(event) {
      // Don't send events in development
      if (process.env.NODE_ENV === 'development') {
        console.info('[Sentry] Would have sent (suppressed in dev):', event);
        return null;
      }
      return event;
    },
  });
} else {
  console.info(
    '[Sentry] NEXT_PUBLIC_SENTRY_DSN not set — error tracking disabled. ' +
    'Get a free DSN at sentry.io',
  );
}
