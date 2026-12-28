import { fileURLToPath } from 'node:url';

// Where this server forwards /api requests. The production image sets it at build time.
const controlApiUrl = (process.env.CONTROL_API_URL ?? 'http://127.0.0.1:4000').replace(/\/+$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@jostrix/ui', '@jostrix/config', '@jostrix/types'],
  typedRoutes: false,
  devIndicators: false,
  // Produces a small self-contained server for the production image.
  output: 'standalone',
  outputFileTracingRoot: fileURLToPath(new URL('../../', import.meta.url)),
  // Static icons and the link preview are generated ahead of time.
  images: { unoptimized: true },
  outputFileTracingExcludes: {
    '*': ['node_modules/@img/**', 'node_modules/sharp/**', 'node_modules/typescript/**'],
  },
  async redirects() {
    return [
      { source: '/contact-sales', destination: '/contact', permanent: true },
      { source: '/about', destination: '/', permanent: true },
      { source: '/compare', destination: '/pricing', permanent: true },
      { source: '/app/docs', destination: '/docs', permanent: true },
      { source: '/app/team', destination: '/app/settings', permanent: true },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${controlApiUrl}/:path*`,
      },
    ];
  },
  webpack(config) {
    config.resolve.extensionAlias = {
      '.js': ['.ts', '.tsx', '.js'],
      '.mjs': ['.mts', '.mjs'],
      '.cjs': ['.cts', '.cjs'],
    };
    return config;
  },
};

export default nextConfig;
