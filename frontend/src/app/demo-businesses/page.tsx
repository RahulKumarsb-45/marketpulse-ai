'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Store } from 'lucide-react';
import { PublicShell } from '@/components/layout/public-shell';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageLoading } from '@/components/ui/spinner';
import { api } from '@/lib/api-client';
import { formatMoney } from '@/lib/utils';
import type { DemoBusinessSummary } from '@/types/api';

export default function DemoBusinessesPage() {
  const [profiles, setProfiles] = React.useState<DemoBusinessSummary[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadProfiles = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.demoBusinesses.list();
      setProfiles(res.profiles);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load demo business profiles',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  return (
    <PublicShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Demo Business Profiles
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Explore five fictional business dashboards with internally consistent
              illustrative marketing economics.
            </p>
          </div>
          <Link href="/simulator">
            <Button variant="outline" size="sm">
              Open Investment Simulator
            </Button>
          </Link>
        </div>

        <Alert variant="info" title="DEMO DATA — FICTIONAL BUSINESS — NOT REAL CUSTOMER DATA">
          All profiles, budgets, campaign metrics, and unit economics shown here are
          illustrative fictional examples created for exploration — not real customer data
          or industry benchmarks.
        </Alert>

        {isLoading ? (
          <PageLoading label="Loading demo businesses..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadProfiles} />
        ) : profiles.length === 0 ? (
          <EmptyState
            icon={Store}
            title="No demo profiles available"
            description="Run the database seed script to populate the five demo business profiles."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {profiles.map((profile) => (
              <Card key={profile.slug} className="flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="secondary">{profile.category}</Badge>
                    <Badge variant="outline" className="text-[10px]">
                      Fictional Demo
                    </Badge>
                  </div>
                  <CardTitle className="mt-2 text-lg">{profile.name}</CardTitle>
                  <CardDescription>{profile.shortDescription}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-md bg-muted/50 p-3 text-xs space-y-1">
                    <div className="text-muted-foreground">Example Product / Service</div>
                    <div className="font-semibold text-foreground">
                      {profile.exampleProduct}
                    </div>
                    <div className="flex justify-between pt-1 text-muted-foreground">
                      <span>
                        Price: {formatMoney(profile.sellingPrice, profile.currency)}
                      </span>
                      <span>
                        Budget: {formatMoney(profile.marketingBudget, profile.currency)}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] font-medium text-muted-foreground">
                    {profile.disclaimer}
                  </p>

                  <Link href={`/demo-businesses/${profile.slug}`} className="block">
                    <Button className="w-full" size="sm">
                      View Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
