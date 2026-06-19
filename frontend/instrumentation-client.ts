import * as Sentry from '@sentry/nextjs';

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV,
    tracesSampleRate: 0.1,
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
    ignoreErrors: [
      'AuthSessionMissingError',
      'NetworkError',
      'Failed to fetch',
      'Load failed',
    ],
    beforeSend(event) {
      if (process.env.NODE_ENV === 'development') {
        return null;
      }
      return event;
    },
  });
}

// Required by @sentry/nextjs for navigation instrumentation
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
