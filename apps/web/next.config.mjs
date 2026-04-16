/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@jostrix/ui', '@jostrix/config', '@jostrix/types'],
  typedRoutes: false,
  async rewrites() {
    const controlApiUrl = process.env.CONTROL_API_URL ?? process.env.API_URL ?? 'http://127.0.0.1:4000';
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
