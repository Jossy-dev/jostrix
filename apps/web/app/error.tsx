'use client';

import { Button } from '@jostrix/ui';
import { StatusBanner } from '@/components/dashboard/state-patterns';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="space-y-6 px-4 py-6 lg:px-0">
      <StatusBanner
        tone="danger"
        title="The dashboard hit an unexpected error"
        description={error.message || 'Try reloading this view. If the problem continues, check the API service logs.'}
        action={
          <Button variant="secondary" onClick={reset}>
            Reload view
          </Button>
        }
      />
    </div>
  );
}
