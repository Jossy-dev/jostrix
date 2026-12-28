'use client';

import { useTheme } from '@/components/layout/theme';
import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

interface TurnstileApi {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/**
 * Cloudflare's bot check. Calls `onToken` with a token once the visitor passes, and with null when the
 * token expires. A token works once, so give the component a new `key` to get another.
 */
export function Turnstile({
  siteKey,
  action,
  onToken,
}: {
  siteKey: string;
  action: string;
  onToken: (token: string | null) => void;
}) {
  const theme = useTheme();
  const container = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    const api = window.turnstile;
    if (!isLoaded || !api || !container.current) {
      return;
    }

    onToken(null);
    const widgetId = api.render(container.current, {
      sitekey: siteKey,
      action,
      theme,
      size: container.current.clientWidth < 300 ? 'compact' : 'flexible',
      callback: (token: string) => {
        setHasFailed(false);
        onToken(token);
      },
      'expired-callback': () => onToken(null),
      'error-callback': () => {
        setHasFailed(true);
        onToken(null);
      },
    });
    return () => api.remove(widgetId);
  }, [action, isLoaded, onToken, siteKey, theme]);

  return (
    <div>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setIsLoaded(true)}
        onError={() => setHasFailed(true)}
      />
      <div ref={container} className="min-h-[65px]" />
      {hasFailed ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          The security check could not load. Turn off any blocker for this page and reload it.
        </p>
      ) : null}
    </div>
  );
}
