import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const legacyDashboardRoots = [
  '/projects',
  '/databases',
  '/usage',
  '/billing',
  '/api-keys',
  '/team',
  '/settings',
  '/audit-logs',
];

export function middleware(request: NextRequest) {
  const accessToken = request.cookies.get('jostrix_access_token')?.value;
  const refreshToken = request.cookies.get('jostrix_refresh_token')?.value;
  const hasSession = Boolean(accessToken || refreshToken);
  const pathname = request.nextUrl.pathname;
  const legacyDashboardRoute = legacyDashboardRoots.find((route) => pathname === route || pathname.startsWith(`${route}/`));

  if (legacyDashboardRoute) {
    const dashboardUrl = new URL(`/app${pathname}${request.nextUrl.search}`, request.url);
    return NextResponse.redirect(dashboardUrl);
  }

  if (pathname.startsWith('/app') && !hasSession) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if ((pathname === '/login' || pathname === '/signup') && hasSession) {
    return NextResponse.redirect(new URL('/app', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/app/:path*',
    '/login',
    '/signup',
    '/projects/:path*',
    '/databases/:path*',
    '/usage',
    '/billing',
    '/api-keys',
    '/team',
    '/settings',
    '/audit-logs',
  ],
};
