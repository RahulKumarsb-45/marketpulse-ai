'use client';

import Link from 'next/link';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function UpgradePrompt({
  title = 'Plan Limit Reached',
  message,
  ctaLabel = 'View Plans & Upgrade',
}: {
  title?: string;
  message: string;
  ctaLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm sm:flex-row sm:items-center"
    >
      <div className="space-y-1">
        <p className="flex items-center gap-1.5 font-semibold text-foreground">
          <Sparkles className="h-4 w-4 text-amber-500" />
          {title}
        </p>
        <p className="text-xs text-muted-foreground sm:text-sm">{message}</p>
      </div>
      <Link href="/pricing" className="shrink-0">
        <Button size="sm" variant="default" className="gap-1.5">
          {ctaLabel}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Button>
      </Link>
    </div>
  );
}
