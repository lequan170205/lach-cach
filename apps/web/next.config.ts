import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // A folder that runs without node_modules, for the container image.
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        // No other site may show a page in a frame and have its buttons clicked.
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
      ],
    },
  ],
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
};

export default nextConfig;
