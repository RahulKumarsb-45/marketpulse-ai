'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { cn } from '@/lib/utils';

export interface AIStatusInfo {
  enabled: boolean;
  configured: boolean;
  provider: string;
  model: string;
  dailyLimit: number;
  usedToday: number;
}

const AI_TABS = [
  { href: '/ai-analyst/overview', label: 'Overview & Diagnosis' },
  { href: '/ai-analyst/chat', label: 'Marketing Chat' },
  { href: '/ai-analyst/recommendations', label: 'Recommendations' },
  { href: '/ai-analyst/reports', label: 'AI Reports' },
  { href: '/ai-analyst/history', label: 'History & Usage' },
];

export function AIShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { activeWorkspace } = useWorkspace();
  const [status, setStatus] = React.useState<AIStatusInfo | null>(null);

  React.useEffect(() => {
    if (!activeWorkspace) return;
    fetch(`/api/ai/status?workspaceId=${activeWorkspace.id}`, {
      credentials: 'include',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json) setStatus(json);
      })
      .catch(() => {});
  }, [activeWorkspace]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
              {status && (
                <Badge variant={status.configured ? 'success' : 'secondary'}>
                  {status.configured
                    ? `AI Ready (${status.provider}: ${status.model})`
                    : 'AI Disabled / Unconfigured'}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          </div>
          {status && (
            <div className="text-xs text-muted-foreground">
              Daily Quota: {status.usedToday} / {status.dailyLimit} requests
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 border-b pb-3 print:hidden">
          {AI_TABS.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm',
                  active
                    ? 'bg-primary text-primary-foreground shadow-soft'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        {status && !status.configured && (
          <Alert variant="info" title="AI Provider Unavailable (Optional Module)">
            Live AI generation requires configuring <code>GEMINI_API_KEY</code> on the
            backend. All verified analytics, deterministic health observations, campaigns,
            experiments, and simulator features remain 100% operational.
          </Alert>
        )}

        {children}
      </div>
    </AppShell>
  );
}
