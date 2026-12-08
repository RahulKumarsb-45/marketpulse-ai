'use client';

import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageLoading } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AIShell } from '@/features/ai/ai-shell';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { formatDate } from '@/lib/utils';

interface UsageResponse {
  dailyLimit: number;
  usedToday: number;
  totalTokens: number;
  records: Array<{
    id: string;
    feature: string;
    provider: string;
    model: string;
    status: string;
    totalTokens: number;
    createdAt: string;
  }>;
}

export default function AIHistoryPage() {
  const { activeWorkspace } = useWorkspace();
  const [usage, setUsage] = React.useState<UsageResponse | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    if (!activeWorkspace) return;
    setIsLoading(true);
    fetch(`/api/ai/usage?workspaceId=${activeWorkspace.id}`, {
      credentials: 'include',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json) setUsage(json);
      })
      .finally(() => setIsLoading(false));
  }, [activeWorkspace]);

  return (
    <AIShell
      title="AI Usage & Request History"
      description="Track AI requests, token usage, and daily workspace limits"
    >
      {isLoading || !usage ? (
        <PageLoading label="Loading usage records..." />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Requests Used Today</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {usage.usedToday} / {usage.dailyLimit}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Total Logged Tokens</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {usage.totalTokens.toLocaleString()}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Recent Requests</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">
                  {usage.records.length}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent AI Requests</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Feature</TableHead>
                    <TableHead>Provider & Model</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Tokens</TableHead>
                    <TableHead>Timestamp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {usage.records.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.feature}</TableCell>
                      <TableCell>
                        {r.provider} ({r.model})
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            r.status === 'SUCCESS'
                              ? 'success'
                              : r.status === 'DISABLED'
                                ? 'secondary'
                                : 'destructive'
                          }
                        >
                          {r.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="tabular-nums">{r.totalTokens}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDate(r.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </AIShell>
  );
}
