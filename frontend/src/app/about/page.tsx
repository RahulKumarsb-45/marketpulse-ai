'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  FlaskConical,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { PublicShell } from '@/components/layout/public-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const CAPABILITIES = [
  {
    icon: BarChart3,
    title: 'Marketing Analytics',
    description:
      'Analyze spend, clicks, leads, customers, and attributed revenue across channels and date windows.',
  },
  {
    icon: Megaphone,
    title: 'Campaign Performance Tracking',
    description:
      'Log or CSV-import daily campaign records and monitor budget utilization, CTR, CPC, CPM, and ROAS.',
  },
  {
    icon: Target,
    title: 'Business KPI Monitoring',
    description:
      'Track workspace and business-level KPIs with strict single-currency safeguards and period comparisons.',
  },
  {
    icon: Calculator,
    title: 'Marketing Budget Simulator',
    description:
      'Model Conservative, Expected, and Optimistic outcomes across 8 channels before committing ad spend.',
  },
  {
    icon: TrendingUp,
    title: 'Budget Allocation Assistant',
    description:
      'Evaluate marginal ROAS across paid channels with a 10% diversification floor and contribution guardrails.',
  },
  {
    icon: FlaskConical,
    title: 'A/B Experiment Analysis',
    description:
      'Run two-proportion Z-tests, compute confidence intervals, and estimate required sample size.',
  },
  {
    icon: Sparkles,
    title: 'AI Marketing Analyst',
    description:
      'Optional Gemini-powered diagnostics grounded strictly in your verified workspace metrics.',
  },
  {
    icon: CheckCircle2,
    title: 'Revenue & Profitability Analysis',
    description:
      'Separate revenue from COGS, Gross Profit, and Marketing Contribution so unit costs are never ignored.',
  },
];

const PHILOSOPHY = [
  {
    title: 'Transparent calculations',
    detail:
      'Every KPI, ratio, and statistical test is documented with its exact formula and edge cases.',
  },
  {
    title: 'Data-driven decisions',
    detail:
      'Missing product costs or insufficient sample sizes are surfaced clearly instead of hidden behind synthetic numbers.',
  },
  {
    title: 'Explainable AI',
    detail:
      'AI insights interpret verified backend calculations and never replace deterministic financial math.',
  },
  {
    title: 'Business-focused analytics',
    detail:
      'Metrics emphasize unit economics, customer acquisition cost, and contribution margin over vanity clicks.',
  },
  {
    title: 'Privacy and security',
    detail:
      'Strict workspace isolation, server-side authorization, and backend-only AI credentials protect your data.',
  },
];

export default function AboutPage() {
  return (
    <PublicShell>
      <div className="space-y-12">
        {/* 1. Hero Section */}
        <section className="rounded-2xl border bg-card p-6 shadow-subtle sm:p-10">
          <div className="max-w-3xl space-y-4">
            <Badge variant="outline">About Us</Badge>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              About MarketPulse AI
            </h1>
            <p className="text-lg font-medium text-primary">
              Smarter Marketing Decisions. Measurable Business Growth.
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              MarketPulse AI is a marketing intelligence, investment simulation, and
              experimentation platform designed to help businesses understand where their
              marketing budget goes, how campaigns actually perform, and which decisions
              deserve their next investment.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/simulator">
                <Button variant="outline" className="gap-1.5">
                  Explore Features
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/register">
                <Button className="gap-1.5">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* 2. Our Mission */}
        <section className="space-y-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Our Mission</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Built around clarity, financial discipline, and practical decision support.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              'Help businesses make data-driven marketing decisions.',
              'Make complex marketing calculations understandable.',
              'Help businesses optimize marketing budgets.',
              'Improve marketing performance through analytics and AI.',
            ].map((item) => (
              <Card key={item}>
                <CardContent className="flex items-start gap-3 pt-6">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <p className="text-sm font-medium text-foreground">{item}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* 3. What We Do */}
        <section className="space-y-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">What We Do</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              End-to-end marketing planning, tracking, experimentation, and analysis.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <Card key={cap.title} className="h-full">
                  <CardHeader className="pb-2">
                    <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-base">{cap.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-xs leading-relaxed sm:text-sm">
                      {cap.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* 4. Why MarketPulse AI? */}
        <section className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Why MarketPulse AI?</CardTitle>
              <CardDescription>
                Move from guesswork to verifiable, unit-economics-aware marketing.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {[
                'Understand marketing performance across channels and campaigns.',
                'Track spending and revenue alongside product unit costs.',
                'Identify underperforming campaigns early with automated flags.',
                'Optimize budgets before spending using the Investment Simulator.',
                'Make evidence-based decisions with statistical A/B testing.',
              ].map((point) => (
                <div key={point} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{point}</span>
                </div>
              ))}
              <div className="flex items-start gap-2.5 pt-1">
                <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  Understand every calculation through{' '}
                  <Link
                    href="/methodology"
                    className="font-medium text-primary hover:underline"
                  >
                    How It’s Calculated
                  </Link>
                  .
                </span>
              </div>
            </CardContent>
          </Card>

          {/* 5. Our Product Philosophy */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Our Product Philosophy
              </CardTitle>
              <CardDescription>
                Engineering principles that guide every module in MarketPulse AI.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {PHILOSOPHY.map((p) => (
                <div key={p.title} className="rounded-lg border bg-muted/30 p-3">
                  <p className="text-sm font-semibold text-foreground">{p.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{p.detail}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>

        {/* 6. CTA Section */}
        <section className="rounded-2xl border bg-primary/5 p-6 text-center sm:p-10">
          <h2 className="text-2xl font-semibold tracking-tight">
            Ready to bring clarity to your marketing?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
            Start on the Free plan with 1 business profile and upgrade when your team
            needs expanded analytics, experimentation, or AI capacity.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/register">
              <Button>Start with Free</Button>
            </Link>
            <Link href="/pricing">
              <Button variant="outline">Explore Pricing</Button>
            </Link>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
