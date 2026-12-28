'use client';

import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button } from '@jostrix/ui';
import { copyTextToClipboard } from '@/lib/utils';

export function CopyButton({ value, label = 'Copy' }: { value: string; label?: string }) {
  const [isCopied, setIsCopied] = useState(false);
  const Icon = isCopied ? Check : Copy;

  useEffect(() => {
    if (isCopied) {
      const timer = setTimeout(() => setIsCopied(false), 2_000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isCopied]);

  async function handleCopy() {
    try {
      if (!(await copyTextToClipboard(value))) {
        throw new Error();
      }
      setIsCopied(true);
    } catch {
      const { toast } = await import('sonner');
      toast.error('Your browser blocked copying. Select the text and copy it yourself.');
    }
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      className="shrink-0 gap-2"
      onClick={() => void handleCopy()}
    >
      <Icon className="h-4 w-4" aria-hidden />
      <span aria-live="polite">{isCopied ? 'Copied' : label}</span>
    </Button>
  );
}
