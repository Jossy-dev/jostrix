import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { middleware } from './middleware';

function visit(path: string, cookie?: string) {
  return middleware(
    new NextRequest(`http://localhost:3000${path}`, {
      headers: {
        host: 'example.com',
        'x-forwarded-host': 'example.com',
        'x-forwarded-proto': 'https',
        ...(cookie ? { cookie } : {}),
      },
    }),
  ).headers.get('location');
}

describe('middleware', () => {
  it('sends signed-out visitors to the public login address', () => {
    expect(visit('/app/projects')).toBe('https://example.com/login?redirect=%2Fapp%2Fprojects');
  });

  it('sends signed-in visitors from login to the dashboard', () => {
    expect(visit('/login', 'jostrix_refresh_token=x')).toBe('https://example.com/app');
  });

  it('lets public pages through', () => {
    expect(visit('/login')).toBeNull();
  });
});
