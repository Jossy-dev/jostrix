'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { planCatalog, type PlanKey, type PlanPolicy } from '@jostrix/config';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, buttonClasses } from '@jostrix/ui';
import { toast } from 'sonner';
import { PlanFacts, planPrice } from '@/components/plans/plan-facts';
import { apiRequest } from '@/lib/api';
import { useBillingSummary, useCan, type BillingSummary } from '@/lib/queries';
import { formatDate, formatExactCurrency } from '@/lib/utils';
import { DataTable } from '../data-table';
import { ConfirmDialog } from '../dialog';
import { PageHeader } from '../page-header';
import { PanelSkeleton, QueryErrorCard, StatusBanner } from '../state-patterns';

const plans = Object.values(planCatalog);

export default function BillingPage() {
  const queryClient = useQueryClient();
  const query = useBillingSummary();
  const canChange = useCan('billing:write');
  const [target, setTarget] = useState<PlanPolicy | null>(null);
  const [checkoutResult, setCheckoutResult] = useState<string | null>(null);
  const summary = query.data;

  // Stripe sends people back here with the outcome in the address.
  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get('checkout');
    if (!result) {
      return undefined;
    }
    setCheckoutResult(result);
    window.history.replaceState(null, '', window.location.pathname);
    if (result !== 'success') {
      return undefined;
    }
    // Stripe reports the payment to us separately, usually a few seconds later.
    const timer = setInterval(() => void queryClient.invalidateQueries({ queryKey: ['billing-summary'] }), 3_000);
    const stop = setTimeout(() => clearInterval(timer), 60_000);
    return () => {
      clearInterval(timer);
      clearTimeout(stop);
    };
  }, [queryClient]);

  if (!summary) {
    return query.isError ? (
      <QueryErrorCard
        title="Billing could not be loaded"
        description={query.error.message}
        onRetry={() => void query.refetch()}
      />
    ) : (
      <PanelSkeleton lines={4} />
    );
  }

  async function changePlan(planKey: PlanKey) {
    const result = await apiRequest<{ checkoutUrl: string | null }>('/billing/checkout', {
      method: 'POST',
      body: JSON.stringify({ planKey }),
    });
    if (result.checkoutUrl) {
      window.location.assign(result.checkoutUrl);
      // Keeps the dialog busy until the browser has left this page.
      await new Promise(() => undefined);
    }
    toast.success(`You are now on the ${planCatalog[planKey].name} plan.`);
    await queryClient.invalidateQueries();
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Billing" />

      {checkoutResult === 'success' ? (
        <StatusBanner
          tone="success"
          title="Payment received"
          description="Your new plan shows up here as soon as Stripe confirms it, usually within a minute."
        />
      ) : null}
      {checkoutResult === 'cancelled' ? (
        <StatusBanner title="Checkout was cancelled" description="Nothing was charged and your plan is the same." />
      ) : null}

      <CurrentPlan summary={summary} canChange={canChange} />

      <section aria-labelledby="plans-title" className="space-y-4">
        <h2 id="plans-title" className="text-lg font-semibold text-ink">
          Plans
        </h2>
        {!canChange ? <p className="text-sm text-muted">Only the workspace owner can change the plan.</p> : null}
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
          {plans.map((plan) => {
            const isCurrent = plan.key === summary.currentPlan.key;
            const needsContact = plan.enterpriseContact === true || (!summary.canChangePlanOnline && plan.key !== 'free');
            return (
              <Card key={plan.key} className="billing-plan flex flex-col border-line bg-surface">
                <CardHeader>
                  <div className="flex items-center justify-between gap-3">
                    <CardTitle as="h3">{plan.name}</CardTitle>
                    {isCurrent ? <Badge tone="success">Current plan</Badge> : null}
                  </div>
                  {plan.enterpriseContact ? null : (
                    <div className="text-xl font-semibold text-ink">{planPrice(plan)}</div>
                  )}
                </CardHeader>
                <CardContent className="flex flex-1 flex-col justify-between gap-6">
                  <PlanFacts plan={plan} />
                  {isCurrent ? null : needsContact ? (
                    <Link href="/contact" className={buttonClasses({ variant: 'secondary' })}>
                      Contact us
                    </Link>
                  ) : canChange ? (
                    <Button variant="secondary" onClick={() => setTarget(plan)}>
                      Switch to {plan.name}
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {summary.invoices.length ? (
        <Card className="overflow-hidden border-line bg-surface">
          <CardHeader>
            <CardTitle>Invoices</CardTitle>
          </CardHeader>
          <DataTable
            caption="Invoices"
            items={summary.invoices}
            emptyMessage="No invoices yet."
            minWidthClass="min-w-0"
            columns={[
              { header: 'Period', render: (item) => `${formatDate(item.periodStart)} to ${formatDate(item.periodEnd)}` },
              { header: 'Amount', render: (item) => formatExactCurrency(item.totalUsd) },
              { header: 'Status', render: (item) => item.status.toLowerCase() },
            ]}
          />
        </Card>
      ) : null}

      {target ? (
        <PlanChangeDialog
          target={target}
          current={summary.currentPlan}
          hasSubscription={summary.hasSubscription}
          onConfirm={() => changePlan(target.key)}
          onClose={() => setTarget(null)}
        />
      ) : null}
    </div>
  );
}

function CurrentPlan({ summary, canChange }: { summary: BillingSummary; canChange: boolean }) {
  const [isOpening, setIsOpening] = useState(false);
  const { currentPlan, estimate, hasSubscription } = summary;

  async function openPortal() {
    setIsOpening(true);
    try {
      const { url } = await apiRequest<{ url: string }>('/billing/portal', { method: 'POST' });
      window.location.assign(url);
    } catch (error) {
      setIsOpening(false);
      toast.error(error instanceof Error ? error.message : 'The billing page could not be opened. Try again.');
    }
  }

  return (
    <Card className="border-line bg-surface">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 space-y-0">
        <CardTitle>{currentPlan.name} plan</CardTitle>
        <div className="flex flex-wrap gap-3">
          <Link href="/app/usage" className={buttonClasses({ size: 'sm', variant: 'secondary' })}>
            See usage
          </Link>
          {hasSubscription && canChange ? (
            <Button size="sm" variant="secondary" disabled={isOpening} onClick={() => void openPortal()}>
              {isOpening ? 'Opening…' : 'Card, invoices and cancellation'}
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        <dl className="divide-y divide-line text-sm">
          {estimate.lineItems.length > 1
            ? estimate.lineItems.map((item) => (
                <div key={item.description} className="flex justify-between gap-4 py-2">
                  <dt className="text-muted">{item.description}</dt>
                  <dd className="tabular-nums">{formatExactCurrency(item.amountUsd)}</dd>
                </div>
              ))
            : null}
          <div className="flex justify-between gap-4 py-2 font-medium text-ink">
            <dt>Estimated cost this month so far</dt>
            <dd className="tabular-nums">{formatExactCurrency(estimate.subtotalUsd)}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

function PlanChangeDialog({
  target,
  current,
  hasSubscription,
  onConfirm,
  onClose,
}: {
  target: PlanPolicy;
  current: PlanPolicy;
  hasSubscription: boolean;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const losesMemory = target.databaseMemoryMb < current.databaseMemoryMb;

  return (
    <ConfirmDialog
      title={`Switch to ${target.name}?`}
      confirmLabel={hasSubscription ? 'Continue to Stripe' : `Switch to ${target.name}`}
      busyLabel="Switching…"
      onConfirm={onConfirm}
      onClose={onClose}
    >
      <p className="text-base font-medium text-ink">{planPrice(target)}</p>
      <PlanFacts plan={target} />
      {hasSubscription ? (
        <p>You have a subscription, so the change is made on Stripe&apos;s billing page.</p>
      ) : target.key !== 'free' ? (
        <p>If a payment is needed, you confirm it on Stripe&apos;s page first.</p>
      ) : null}
      {losesMemory ? <p>Your usage has to fit the new limits. If it does not, we tell you what to change.</p> : null}
    </ConfirmDialog>
  );
}
