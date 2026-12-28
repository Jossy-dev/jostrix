'use client';

import { useEffect } from 'react';
import { Button } from '@jostrix/ui';
import { StatusBanner } from '@/components/dashboard/state-patterns';

export default function DashboardError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <StatusBanner
      tone="danger"
      title="This page stopped working"
      description="Your databases are not affected."
      action={
        <Button variant="secondary" className="shrink-0" onClick={reset}>
          Try again
        </Button>
      }
    />
  );
}
