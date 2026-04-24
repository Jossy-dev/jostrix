'use client'

import './globals.css'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { DashboardShell } from '@/components/layout/dashboard-shell'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient())

  return (
    <html lang="en">
      <body>
        <QueryClientProvider client={queryClient}>
          <DashboardShell>{children}</DashboardShell>
        </QueryClientProvider>
      </body>
    </html>
  )
}