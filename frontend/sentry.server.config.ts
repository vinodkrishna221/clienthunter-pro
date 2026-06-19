import * as Sentry from '@sentry/nextjs';

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV,
    tracesSampleRate: 0.1,

    // Server-side: no session replay
    // Capture all unhandled promise rejections and exceptions in API routes
    beforeSend(event) {
      // Redact sensitive fields from stack traces
      if (event.request?.headers) {
        const headers = event.request.headers;
        if (headers['x-supabase-anon-key']) headers['x-supabase-anon-key'] = '[REDACTED]';
        if (headers['authorization']) headers['authorization'] = '[REDACTED]';
      }
      return event;
    },
  });
}
