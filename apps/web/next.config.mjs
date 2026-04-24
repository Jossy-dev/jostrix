function isAbsoluteHttpUrl(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value);
}

function isPrivateOrLocalHost(hostname) {
  if (!hostname) {
    return false;
  }

  const normalized = hostname.toLowerCase();

  if (
    normalized === 'localhost' ||
    normalized === '0.0.0.0' ||
    normalized === '127.0.0.1' ||
    normalized === '::1'
  ) {
    return true;
  }

  if (normalized.startsWith('10.') || normalized.startsWith('192.168.')) {
    return true;
  }

  const match172 = normalized.match(/^172\.(\d{1,3})\./);
  if (match172) {
    const secondOctet = Number(match172[1]);
    if (secondOctet >= 16 && secondOctet <= 31) {
      return true;
    }
  }

  return false;
}

function resolveControlApiUrl() {
  const configuredUrl = process.env.CONTROL_API_URL ?? process.env.API_URL;
  const publicBaseUrl = process.env.NEXT_PUBLIC_CONTROL_API_BASE_URL;
  const candidateUrl = configuredUrl ?? (isAbsoluteHttpUrl(publicBaseUrl) ? publicBaseUrl : undefined);
  const shouldEnforceProductionConfig =
    process.env.VERCEL === '1' ||
    process.env.RENDER === 'true' ||
    process.env.CI === 'true';

  if (!candidateUrl) {
    if (shouldEnforceProductionConfig) {
      throw new Error(
        'Missing CONTROL_API_URL for production web deploy. Set CONTROL_API_URL to your public control API origin.',
      );
    }

    return 'http://127.0.0.1:4000';
  }

  const normalizedUrl = candidateUrl.replace(/\/+$/, '');
  const hostname = new URL(normalizedUrl).hostname;

  if (shouldEnforceProductionConfig && isPrivateOrLocalHost(hostname)) {
    throw new Error(
      `Invalid production CONTROL_API_URL target: ${normalizedUrl}. Use a public control API origin, not a local or private address.`,
    );
  }

  return normalizedUrl;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@jostrix/ui', '@jostrix/config', '@jostrix/types'],
  typedRoutes: false,
  async rewrites() {
    const controlApiUrl = resolveControlApiUrl();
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
