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

/** Behind a proxy, `request.url` holds the server's internal address, so use the one visitors see. */
function publicUrl(request: NextRequest, path: string) {
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? request.nextUrl.host;
  const protocol = request.headers.get('x-forwarded-proto') ?? request.nextUrl.protocol.replace(':', '');
  return new URL(path, `${protocol}://${host}`);
}

export function middleware(request: NextRequest) {
  const accessToken = request.cookies.get('jostrix_access_token')?.value;
  const refreshToken = request.cookies.get('jostrix_refresh_token')?.value;
  const hasSession = Boolean(accessToken ?? refreshToken);
  const pathname = request.nextUrl.pathname;
  const legacyDashboardRoute = legacyDashboardRoots.find((route) => pathname === route || pathname.startsWith(`${route}/`));

  if (legacyDashboardRoute) {
    const dashboardUrl = publicUrl(request, `/app${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(dashboardUrl);
  }

  if (pathname.startsWith('/app') && !hasSession) {
    const loginUrl = publicUrl(request, '/login');
    loginUrl.searchParams.set('redirect', `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }

  if ((pathname === '/login' || pathname === '/signup') && hasSession) {
    return NextResponse.redirect(publicUrl(request, '/app'));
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
