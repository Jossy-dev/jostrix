'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Toaster } from 'sonner';
import { useTheme } from '@/components/layout/theme';
import { ApiError } from '@/lib/api';

/** A refused request gets the same answer again, so only outages are worth repeating. */
function shouldRetry(failures: number, error: Error) {
  const wasRefused = error instanceof ApiError && error.status < 500;
  return !wasRefused && failures < 3;
}

export default function Providers({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: shouldRetry } } }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster theme={theme} richColors closeButton position="top-right" />
    </QueryClientProvider>
  );
}
