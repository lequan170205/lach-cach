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
    {
      source: '/sounds/:file',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }],
    },
    {
      // Their addresses change with them.
      source: '/pictures/:file',
      headers: [
        { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
      ],
    },
  ],
  // Found by name, which the build cannot follow.
  outputFileTracingIncludes: {
    '/products/*/image': ['./public/pictures/*-720.webp'],
    '/builder/image': ['./public/pictures/build-*-1100.webp'],
  },
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
};

export default nextConfig;
