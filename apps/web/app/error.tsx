'use client';

import { useEffect } from 'react';
import { Button } from '@jostrix/ui';

export default function PageError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-start justify-center gap-6 px-6">
      <div className="kicker">JoStrix</div>
      <h1 className="text-2xl font-semibold text-ink">This page stopped working</h1>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
