'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { PublicShell } from '@/components/layout/public-shell';
import { Badge } from '@/components/ui/badge';
import { ErrorState } from '@/components/ui/error-state';
import { PageLoading } from '@/components/ui/spinner';
import { SimulatorResultsView } from '@/features/simulator/simulator-results-view';
import { api, ApiClientError } from '@/lib/api-client';
import type { SavedSimulation } from '@/types/api';

export default function SharedSimulationPage() {
  const params = useParams<{ shareToken: string }>();
  const shareToken = params.shareToken;

  const [simulation, setSimulation] = React.useState<SavedSimulation | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    api.simulations
      .getByShareToken(shareToken)
      .then((res) => {
        if (active) setSimulation(res.simulation);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'Shared simulation could not be loaded',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shareToken]);

  return (
    <PublicShell>
      <div className="space-y-6">
        <Link
          href="/simulator"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground print:hidden"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Investment Simulator
        </Link>

        {isLoading ? (
          <PageLoading label="Loading shared simulation..." />
        ) : error || !simulation ? (
          <ErrorState message={error || 'Shared simulation not found'} />
        ) : (
          <div className="space-y-6">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight">
                  {simulation.businessName || simulation.productName}
                </h1>
                <Badge>{simulation.businessCategory}</Badge>
                <Badge variant="outline">Shared Simulation</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Product/Service: {simulation.productName} • Duration:{' '}
                {simulation.campaignDuration}
              </p>
            </div>

            <SimulatorResultsView
              businessName={simulation.businessName}
              businessCategory={simulation.businessCategory}
              productName={simulation.productName}
              currency={simulation.currency}
              results={simulation.resultsJson}
            />
          </div>
        )}
      </div>
    </PublicShell>
  );
}
