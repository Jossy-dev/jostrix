export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://jostrix.com').replace(
  /\/+$/,
  '',
);
export const publicPaths = [
  '/',
  '/pricing',
  '/docs',
  '/docs/redis-compatibility',
  '/docs/rest-api',
  '/security',
  '/contact',
];
