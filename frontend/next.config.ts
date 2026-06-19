import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs';

const rawUrl = process.env.NEXT_PUBLIC_VOICE_BACKEND_URL || 'http://localhost:8000';
const VOICE_BACKEND_URL = rawUrl.replace(/\/$/, '');

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        // Existing: voice API proxy
        source: '/voice-api/:path*',
        destination: `${VOICE_BACKEND_URL}/api/:path*`,
      },
      {
        // Existing: pipeline API proxy
        source: '/pipeline-api/:path*',
        destination: `${VOICE_BACKEND_URL}/api/:path*`,
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  // Sentry organization and project (from env or hardcoded for local dev)
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,

  // Suppress Sentry build output in CI/CD
  silent: !process.env.CI,

  // Webpack-level instrumentation config
  webpack: {
    autoInstrumentServerFunctions: true,
    autoInstrumentMiddleware: true,
    autoInstrumentAppDirectory: true,
  },

  // Upload source maps for readable stack traces in Sentry
  sourcemaps: {
    deleteSourcemapsAfterUpload: true,
  },

  // Don't block builds if Sentry upload fails
  errorHandler: (err: Error) => {
    console.warn('[Sentry] Build integration warning:', err.message);
  },
});
