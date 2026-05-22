import type { NextConfig } from 'next';

const VOICE_BACKEND_URL = process.env.NEXT_PUBLIC_VOICE_BACKEND_URL || 'http://localhost:8000';

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        // Proxy all /voice-api/* requests to the FastAPI backend
        // Example: /voice-api/call → http://localhost:8000/api/call
        source: '/voice-api/:path*',
        destination: `${VOICE_BACKEND_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
