import * as Sentry from '@sentry/nextjs';

export async function register() {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

  if (!dsn) return;

  if (process.env.NEXT_RUNTIME === 'nodejs') {
    Sentry.init({
      dsn,
      environment: process.env.NODE_ENV,
      tracesSampleRate: 0.1,
      beforeSend(event) {
        // Redact sensitive request headers from stack traces
        if (event.request?.headers) {
          const headers = event.request.headers as Record<string, string>;
          if (headers['x-supabase-anon-key']) headers['x-supabase-anon-key'] = '[REDACTED]';
          if (headers['authorization']) headers['authorization'] = '[REDACTED]';
        }
        return event;
      },
    });
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    Sentry.init({
      dsn,
      environment: process.env.NODE_ENV,
      tracesSampleRate: 0.1,
    });
  }
}

// Capture errors from nested React Server Components
export const onRequestError = Sentry.captureRequestError;

