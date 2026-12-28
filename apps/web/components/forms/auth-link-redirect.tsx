'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { authLinkDestination } from '@/lib/supabase-redirect';

/**
 * Supabase sends people to the home page when it does not accept the address we asked for.
 * This passes the link on to the page that can handle it.
 */
export function AuthLinkRedirect() {
  const router = useRouter();

  useEffect(() => {
    const destination = authLinkDestination(window.location.hash);
    if (destination) {
      router.replace(destination);
    }
  }, [router]);

  return null;
}
