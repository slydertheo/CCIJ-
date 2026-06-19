/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  basePath: process.env.NEXT_BASE_PATH || '',
  env: {
    // Exposé côté client pour que apiFetch() préfixe les appels /api avec le basePath
    NEXT_PUBLIC_BASE_PATH: process.env.NEXT_BASE_PATH || '',
  },

  // Proxy /api/* → backend Express (Docker: cj-api:3000, local: localhost:3000)
  async rewrites() {
    const apiBase = process.env.API_INTERNAL_URL ?? 'http://localhost:3000';
    return [
      {
        source: '/api/:path*',
        destination: `${apiBase}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
