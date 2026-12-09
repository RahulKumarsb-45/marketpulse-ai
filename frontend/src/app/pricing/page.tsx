'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Check,
  CreditCard,
  HelpCircle,
  Info,
  Sparkles,
} from 'lucide-react';
import { PublicShell } from '@/components/layout/public-shell';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { PageLoading } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuth } from '@/features/auth/auth-context';
import { api, ApiClientError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import type {
  BillingPeriod,
  PublicPlansResponse,
  SubscriptionPlanCode,
  SubscriptionPlanItem,
} from '@/types/api';

const PRICING_FAQS = [
  {
    q: 'Are prices inclusive or exclusive of GST?',
    a: 'All displayed paid plan prices (Pro ₹499/month and Max ₹1,499/month) are exclusive of 18% GST. The GST amount and final payable total are shown transparently on each card before checkout.',
  },
  {
    q: 'How do upgrades and downgrades work?',
    a: 'Upgrading increases your business profile, AI daily request, export, and active experiment limits. Downgrading to a lower tier preserves your existing data; if your existing business count exceeds the lower plan limit, creating new businesses is blocked until you are within the limit.',
  },
  {
    q: 'How do renewal and cancellation work?',
    a: 'Paid subscriptions are structured for Monthly or Annual billing periods. Cancelling stops renewal at the end of the current billing period while keeping access active until period end.',
  },
  {
    q: 'Why does clicking Upgrade show a payment configuration notice?',
    a: 'No live payment gateway (such as Razorpay) is configured yet in this environment. MarketPulse AI never simulates payments or creates fake transactions.',
  },
];

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function PricingPage() {
  const { user } = useAuth();
  const [plansData, setPlansData] = React.useState<PublicPlansResponse | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [billingPeriod, setBillingPeriod] =
    React.useState<BillingPeriod>('MONTHLY');
  const [checkoutNotice, setCheckoutNotice] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.subscriptions.plans();
        if (active) setPlansData(res);
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'Failed to load subscription plans.',
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handlePlanSelect = async (plan: SubscriptionPlanItem) => {
    setCheckoutNotice(null);
    if (plan.code === 'FREE') {
      return;
    }
    if (!user) {
      setCheckoutNotice(
        `Please sign in or create an account first. Note: ${plansData?.paymentGateway.message || 'Online billing is not configured yet.'}`,
      );
      return;
    }
    try {
      await api.subscriptions.checkout({
        planCode: plan.code,
        billingPeriod,
      });
    } catch (err) {
      setCheckoutNotice(
        err instanceof ApiClientError
          ? err.message
          : 'Online payment gateway is not configured yet.',
      );
    }
  };

  const featureRows = React.useMemo(() => {
    if (!plansData || plansData.plans.length === 0) return [];
    const baseFeatures = plansData.plans[0].features;
    return baseFeatures.map((feat) => {
      const byPlan: Record<SubscriptionPlanCode, string> = {
        FREE: '—',
        PRO: '—',
        MAX: '—',
      };
      for (const p of plansData.plans) {
        const match = p.features.find((f) => f.featureKey === feat.featureKey);
        if (match) byPlan[p.code] = match.accessLevel;
      }
      return {
        key: feat.featureKey,
        name: feat.featureName,
        byPlan,
      };
    });
  }, [plansData]);

  return (
    <PublicShell>
      <div className="space-y-12">
        {/* Header */}
        <section className="space-y-4 text-center">
          <Badge variant="outline">Pricing &amp; Plans</Badge>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Simple, Transparent Pricing
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-muted-foreground sm:text-base">
            Choose the right plan for your business and grow with confidence.
          </p>

          {/* Monthly / Annual Toggle */}
          <div className="inline-flex items-center gap-1 rounded-xl border bg-card p-1 shadow-subtle">
            <button
              type="button"
              onClick={() => setBillingPeriod('MONTHLY')}
              className={cn(
                'rounded-lg px-4 py-1.5 text-sm font-medium transition-colors',
                billingPeriod === 'MONTHLY'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingPeriod('ANNUAL')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium transition-colors',
                billingPeriod === 'ANNUAL'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              Annual
              <Badge variant="secondary" className="text-[11px]">
                Save 20%
              </Badge>
            </button>
          </div>
        </section>

        {plansData && !plansData.paymentGateway.configured && (
          <Alert variant="info">
            <div className="flex items-start gap-2">
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">
                  Payment Gateway Status: Not Configured
                </p>
                <p className="mt-0.5 text-xs">
                  {plansData.paymentGateway.message} Future India billing option:{' '}
                  {plansData.paymentGateway.recommendedFutureProvider}. Free accounts
                  are active immediately.
                </p>
              </div>
            </div>
          </Alert>
        )}

        {checkoutNotice && (
          <Alert variant="info">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{checkoutNotice}</span>
            </div>
          </Alert>
        )}

        {isLoading ? (
          <PageLoading label="Loading plans..." />
        ) : error ? (
          <Alert variant="error">{error}</Alert>
        ) : plansData ? (
          <>
            {/* 3 Subscription Cards */}
            <section className="grid gap-6 lg:grid-cols-3">
              {plansData.plans.map((plan) => {
                const basePrice =
                  billingPeriod === 'ANNUAL'
                    ? plan.annualPriceInr
                    : plan.monthlyPriceInr;
                const gstAmount =
                  basePrice > 0 && !plan.gstInclusive
                    ? Number(((basePrice * plan.gstRatePct) / 100).toFixed(2))
                    : 0;
                const finalPayable = Number((basePrice + gstAmount).toFixed(2));
                const monthlyEquivalent =
                  billingPeriod === 'ANNUAL' && basePrice > 0
                    ? Number((basePrice / 12).toFixed(2))
                    : basePrice;

                return (
                  <Card
                    key={plan.id}
                    className={cn(
                      'flex flex-col justify-between',
                      plan.recommended &&
                        'border-primary shadow-elevated ring-1 ring-primary/30',
                    )}
                  >
                    <CardHeader className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-xl">{plan.name}</CardTitle>
                        {plan.recommended && (
                          <Badge className="gap-1">
                            <Sparkles className="h-3 w-3" />
                            Recommended
                          </Badge>
                        )}
                      </div>
                      <CardDescription>{plan.description}</CardDescription>

                      <div className="pt-2">
                        {basePrice === 0 ? (
                          <div className="flex items-baseline gap-1">
                            <span className="text-3xl font-bold text-foreground">
                              ₹0
                            </span>
                            <span className="text-sm text-muted-foreground">
                              forever
                            </span>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-3xl font-bold text-foreground">
                                {formatInr(
                                  billingPeriod === 'ANNUAL'
                                    ? monthlyEquivalent
                                    : basePrice,
                                )}
                              </span>
                              <span className="text-sm text-muted-foreground">
                                /month
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {billingPeriod === 'ANNUAL'
                                ? `Billed ${formatInr(basePrice)}/year (${plan.annualDiscountPct}% annual discount)`
                                : 'Billed monthly'}{' '}
                              · Excludes {plan.gstRatePct}% GST
                            </p>
                            <p className="text-xs font-medium text-foreground">
                              Final payable: {formatInr(finalPayable)} (incl.{' '}
                              {formatInr(gstAmount)} GST)
                            </p>
                          </div>
                        )}
                      </div>
                    </CardHeader>

                    <CardContent className="flex flex-1 flex-col justify-between space-y-6">
                      <ul className="space-y-2.5 text-sm">
                        {plan.features.map((feat) => (
                          <li key={feat.id} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <span className="text-xs text-foreground sm:text-sm">
                              {feat.description || `${feat.featureName}: ${feat.accessLevel}`}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {plan.code === 'FREE' ? (
                        <Link href={user ? '/dashboard' : '/register'} className="block">
                          <Button variant="outline" className="w-full">
                            {user ? 'Open Dashboard' : plan.ctaLabel}
                          </Button>
                        </Link>
                      ) : (
                        <Button
                          type="button"
                          variant={plan.recommended ? 'default' : 'outline'}
                          className="w-full"
                          onClick={() => void handlePlanSelect(plan)}
                        >
                          {plan.ctaLabel}
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </section>

            {/* GST & Billing Policy */}
            <section className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Info className="h-4 w-4 text-primary" />
                    GST Transparency
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs leading-relaxed text-muted-foreground">
                  {plansData.gstNote}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    Upgrades &amp; Downgrades
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs leading-relaxed text-muted-foreground">
                  Upgrading expands your business, AI, export, and experiment quotas
                  immediately. Downgrading preserves all existing workspace records; new
                  creations above the lower tier’s limit are blocked safely.
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    Renewal &amp; Cancellation
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs leading-relaxed text-muted-foreground">
                  Subscriptions support Monthly or Annual cycles. Cancelling stops
                  auto-renewal at the end of the active period with no deletion of your
                  historical analytics.
                </CardContent>
              </Card>
            </section>

            {/* Feature Comparison Table */}
            <section className="space-y-4">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">
                  Feature Comparison
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Side-by-side limits and capabilities enforced on the backend.
                </p>
              </div>
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Feature</TableHead>
                        <TableHead>Free</TableHead>
                        <TableHead>Pro</TableHead>
                        <TableHead>Max</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {featureRows.map((row) => (
                        <TableRow key={row.key}>
                          <TableCell className="font-medium">{row.name}</TableCell>
                          <TableCell>{row.byPlan.FREE}</TableCell>
                          <TableCell className="font-medium text-primary">
                            {row.byPlan.PRO}
                          </TableCell>
                          <TableCell>{row.byPlan.MAX}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </section>

            {/* FAQ */}
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-primary" />
                <h2 className="text-xl font-semibold tracking-tight">
                  Pricing &amp; Billing FAQ
                </h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {PRICING_FAQS.map((faq) => (
                  <Card key={faq.q}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm sm:text-base">{faq.q}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        {faq.a}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          </>
        ) : null}
      </div>
    </PublicShell>
  );
}
