'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@jostrix/ui';
import { apiRequest } from '@/lib/api';
import { useBillingSummary } from '@/lib/queries';
import { formatCompactNumber, formatCurrency } from '@/lib/utils';
import { toast } from 'sonner';

export default function BillingPage() {
  const queryClient = useQueryClient();
  const { data: summary } = useBillingSummary();
  const { data: plans } = useQuery({
    queryKey: ['billing-plans'],
    queryFn: () => apiRequest<{ items: Record<string, unknown>[] }>('/billing/plans'),
  });

  async function choosePlan(planKey: string) {
    try {
      const result = await apiRequest<{ checkoutUrl?: string; url?: string }>('/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({ planKey }),
      });
      if (result.checkoutUrl || result.url) {
        window.location.href = result.checkoutUrl ?? result.url ?? '/app/billing';
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ['billing-summary'] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to start checkout');
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Billing summary</CardTitle>
          <CardDescription>Usage-based foundation with clear projected invoice lines.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-sm text-slate-400">Current plan</div>
            <div className="mt-2 text-2xl font-semibold text-white">
              {String((summary?.currentPlan as { name?: string } | undefined)?.name ?? 'Free')}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-sm text-slate-400">Projected invoice</div>
            <div className="mt-2 text-2xl font-semibold text-white">
              {formatCurrency(Number((summary?.estimate as { subtotalUsd?: number } | undefined)?.subtotalUsd ?? 0))}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="text-sm text-slate-400">Commands this month</div>
            <div className="mt-2 text-2xl font-semibold text-white">
              {formatCompactNumber(Number((summary?.usage as { totalCommands?: number } | undefined)?.totalCommands ?? 0))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-4">
        {(plans?.items ?? []).map((plan) => (
          <Card key={String(plan.key)}>
            <CardHeader>
              <CardTitle>{String(plan.name)}</CardTitle>
              <CardDescription>{String(plan.tagline)}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-2xl font-semibold text-white">{formatCurrency(Number(plan.monthlyPriceUsd ?? 0))}</div>
              <div className="text-sm text-slate-400">{formatCompactNumber(Number(plan.monthlyCommands ?? 0))} commands / month</div>
              <Button onClick={() => void choosePlan(String(plan.key))}>
                {String(plan.key) === 'enterprise' ? 'Contact sales' : 'Choose plan'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
