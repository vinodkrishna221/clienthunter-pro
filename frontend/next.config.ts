import type { NextConfig } from 'next';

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
        // NEW: pipeline API proxy
        source: '/pipeline-api/:path*',
        destination: `${VOICE_BACKEND_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
