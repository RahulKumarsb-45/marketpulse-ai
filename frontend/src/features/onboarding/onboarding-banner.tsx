'use client';

import * as React from 'react';
import Link from 'next/link';
import { CheckCircle2, Circle, Sparkles, X } from 'lucide-react';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api } from '@/lib/api-client';
import { cn } from '@/lib/utils';

export function OnboardingBanner() {
  const { activeWorkspace } = useWorkspace();
  const [dismissed, setDismissed] = React.useState(false);
  const [businessCount, setBusinessCount] = React.useState<number | null>(null);
  const [campaignCount, setCampaignCount] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      setDismissed(window.localStorage.getItem('mp_onboarding_dismissed') === '1');
    }
  }, []);

  React.useEffect(() => {
    if (!activeWorkspace) {
      setBusinessCount(0);
      setCampaignCount(0);
      return;
    }
    let cancelled = false;
    Promise.all([
      api.businesses.list(activeWorkspace.id).then((r) => r.businesses.length),
      api.campaigns.list(activeWorkspace.id, { pageSize: 1 }).then((r) => r.pagination.total),
    ])
      .then(([bCount, cCount]) => {
        if (!cancelled) {
          setBusinessCount(bCount);
          setCampaignCount(cCount);
        }
      })
      .catch(() => {
        // Non-blocking onboarding hint
      });
    return () => {
      cancelled = true;
    };
  }, [activeWorkspace]);

  if (dismissed) return null;
  // Hide once user has workspace, business, and at least one campaign
  if (activeWorkspace && businessCount !== null && campaignCount !== null && businessCount > 0 && campaignCount > 0) {
    return null;
  }
  if (activeWorkspace && (businessCount === null || campaignCount === null)) {
    return null;
  }

  const steps = [
    {
      label: 'Create Workspace',
      href: '/workspaces/new',
      done: Boolean(activeWorkspace),
    },
    {
      label: 'Add Business & Product',
      href: '/businesses/new',
      done: Boolean(businessCount && businessCount > 0),
    },
    {
      label: 'Launch Campaign & Log Data',
      href: '/campaigns/new',
      done: Boolean(campaignCount && campaignCount > 0),
    },
    {
      label: 'Explore Analytics & AI',
      href: '/analytics/overview',
      done: false,
    },
  ];

  const handleDismiss = () => {
    setDismissed(true);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('mp_onboarding_dismissed', '1');
    }
  };

  return (
    <div className="mb-6 rounded-xl border border-primary/20 bg-gradient-to-r from-primary/[0.06] via-card to-violet-accent/[0.06] p-4 shadow-soft animate-fade-in">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Getting Started Workflow</span>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss onboarding checklist"
          className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, idx) => (
          <Link
            key={step.label}
            href={step.href}
            className={cn(
              'flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors',
              step.done
                ? 'border-emerald-200/70 bg-emerald-50/70 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                : 'bg-card/80 text-foreground hover:border-primary/40 hover:bg-accent/50',
            )}
          >
            {step.done ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
            <span className="truncate">
              {idx + 1}. {step.label}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
