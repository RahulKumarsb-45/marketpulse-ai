'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageLoading } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import {
  CampaignForm,
  type CampaignFormValues,
} from '@/features/campaigns/campaign-form';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api, ApiClientError } from '@/lib/api-client';
import type { Business } from '@/types/api';

export default function NewCampaignPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { activeWorkspace } = useWorkspace();

  const [businesses, setBusinesses] = React.useState<Business[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!activeWorkspace) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    api.businesses
      .list(activeWorkspace.id)
      .then((res) => setBusinesses(res.businesses))
      .finally(() => setIsLoading(false));
  }, [activeWorkspace]);

  const handleSubmit = async (values: CampaignFormValues) => {
    if (!activeWorkspace) return;
    setServerError(null);
    setIsSubmitting(true);
    try {
      const res = await api.campaigns.create({
        workspaceId: activeWorkspace.id,
        businessId: values.businessId,
        productId: values.productId || null,
        name: values.name,
        description: values.description || null,
        objective: values.objective,
        channel: values.channel,
        campaignType: values.campaignType,
        startDate: values.startDate,
        endDate: values.endDate,
        totalBudget: values.totalBudget,
        dailyBudget: values.dailyBudget || null,
        targetAudience: values.targetAudience || null,
        targetLocation: values.targetLocation || null,
        status: values.status,
        notes: values.notes || null,
      });
      showToast('Campaign created');
      router.push(`/campaigns/${res.campaign.id}`);
    } catch (err) {
      setServerError(
        err instanceof ApiClientError ? err.message : 'Failed to create campaign',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/campaigns"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Campaigns
        </Link>

        {isLoading ? (
          <PageLoading label="Loading workspace businesses..." />
        ) : !activeWorkspace || businesses.length === 0 ? (
          <EmptyState
            title="Create a business first"
            description="Every campaign must belong to a business in your active workspace."
            action={
              <Link href="/businesses/new">
                <Button>Add Business</Button>
              </Link>
            }
          />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Create Campaign</CardTitle>
              <CardDescription>
                Configure objective, channel, budget, and schedule for your campaign.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CampaignForm
                mode="create"
                businesses={businesses}
                submitLabel="Create Campaign"
                cancelHref="/campaigns"
                onSubmit={handleSubmit}
                serverError={serverError}
                isSubmitting={isSubmitting}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
