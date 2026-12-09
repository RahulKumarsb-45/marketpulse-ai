'use client';

import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Building2,
  Calculator,
  FlaskConical,
  Megaphone,
  Sparkles,
  Store,
} from 'lucide-react';
import { PublicShell } from '@/components/layout/public-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/features/auth/auth-context';

const CAPABILITIES = [
  {
    icon: Calculator,
    title: 'Investment Simulator',
    description:
      'Model budget allocation across 8 marketing channels with Conservative, Expected, and Optimistic scenarios.',
    href: '/simulator',
    cta: 'Open Simulator',
  },
  {
    icon: Store,
    title: 'Demo Business Benchmarks',
    description:
      'Explore 5 realistic fictional business profiles across SaaS, DTC, Local Services, and EdTech.',
    href: '/demo-businesses',
    cta: 'Browse Demos',
  },
  {
    icon: Megaphone,
    title: 'Campaign Management',
    description:
      'Track budgets, lifecycle transitions, daily performance logs, CSV imports, and side-by-side comparisons.',
    href: '/campaigns',
    cta: 'Manage Campaigns',
  },
  {
    icon: BarChart3,
    title: 'Marketing Analytics & BI',
    description:
      'Aggregate spend, revenue, CAC, ROAS, funnel conversion, and profitability with period comparisons.',
    href: '/analytics/overview',
    cta: 'View Analytics',
  },
  {
    icon: FlaskConical,
    title: 'Experiment Lab & A/B Tests',
    description:
      'Run controlled experiments with two-proportion z-tests, confidence intervals, and sample-size planning.',
    href: '/experiments',
    cta: 'Open Lab',
  },
  {
    icon: Sparkles,
    title: 'AI Marketing Analyst',
    description:
      'Optional Gemini-powered chat, campaign diagnosis, grounded recommendations, and executive reports.',
    href: '/ai-analyst/overview',
    cta: 'Launch AI Analyst',
  },
];

export default function HomePage() {
  const { user } = useAuth();

  return (
    <PublicShell>
      <div className="space-y-12 py-4 sm:py-8">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/[0.08] via-card to-violet-accent/[0.08] p-6 shadow-soft sm:p-10 lg:p-12">
          <div className="max-w-3xl space-y-5">
            <Badge variant="default" className="gap-1.5 px-3 py-1">
              <Activity className="h-3.5 w-3.5" />
              <span>Marketing Intelligence &amp; Decision Platform</span>
            </Badge>

            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              Plan, simulate, and prove what your marketing actually returns.
            </h1>

            <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">
              MarketPulse AI connects investment simulation, campaign performance tracking,
              unit-economics analytics, statistical A/B testing, and optional Gemini AI
              insights in one unified workspace.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              {user ? (
                <Link href="/businesses">
                  <Button size="lg">
                    Open Workspace
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ) : (
                <Link href="/register">
                  <Button size="lg">
                    Get Started Free
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              )}
              <Link href="/simulator">
                <Button variant="outline" size="lg">
                  <Calculator className="h-4 w-4" />
                  Try Investment Simulator
                </Button>
              </Link>
              <Link href="/demo-businesses">
                <Button variant="ghost" size="lg">
                  <Building2 className="h-4 w-4" />
                  Explore Demo Businesses
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Capabilities Grid */}
        <section className="space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
              End-to-End Marketing Decision Lifecycle
            </h2>
            <p className="text-sm text-muted-foreground">
              Every module is backed by verified PostgreSQL records, Decimal-precision
              financial formulas, and strict workspace isolation.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.title}
                  className="group flex flex-col justify-between transition-all hover:border-primary/40 hover:shadow-elevated"
                >
                  <CardHeader>
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-base">{item.title}</CardTitle>
                    <CardDescription>{item.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                    >
                      <span>{item.cta}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
