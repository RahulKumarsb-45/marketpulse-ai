'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { PageLoading } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import {
  CampaignForm,
  type CampaignFormValues,
} from '@/features/campaigns/campaign-form';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api, ApiClientError } from '@/lib/api-client';
import type { Business, Campaign } from '@/types/api';

export default function EditCampaignPage() {
  const params = useParams<{ campaignId: string }>();
  const campaignId = params.campaignId;
  const router = useRouter();
  const { showToast } = useToast();
  const { activeWorkspace } = useWorkspace();

  const [campaign, setCampaign] = React.useState<Campaign | null>(null);
  const [businesses, setBusinesses] = React.useState<Business[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!activeWorkspace) return;
    setIsLoading(true);
    Promise.all([
      api.campaigns.get(campaignId),
      api.businesses.list(activeWorkspace.id),
    ])
      .then(([campRes, bizRes]) => {
        setCampaign(campRes.campaign);
        setBusinesses(bizRes.businesses);
      })
      .catch((err) => {
        setLoadError(
          err instanceof ApiClientError ? err.message : 'Failed to load campaign',
        );
      })
      .finally(() => setIsLoading(false));
  }, [campaignId, activeWorkspace]);

  const handleSubmit = async (values: CampaignFormValues) => {
    setServerError(null);
    setIsSubmitting(true);
    try {
      await api.campaigns.update(campaignId, {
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
        notes: values.notes || null,
      });
      showToast('Campaign updated');
      router.push(`/campaigns/${campaignId}`);
    } catch (err) {
      setServerError(
        err instanceof ApiClientError ? err.message : 'Failed to update campaign',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href={`/campaigns/${campaignId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Campaign Dashboard
        </Link>

        {isLoading ? (
          <PageLoading label="Loading campaign..." />
        ) : loadError || !campaign ? (
          <ErrorState message={loadError || 'Campaign not found'} />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Edit Campaign</CardTitle>
              <CardDescription>
                Update metadata or budget for {campaign.name}. Historical performance
                records are preserved.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CampaignForm
                mode="edit"
                businesses={businesses}
                initialValues={{
                  businessId: campaign.businessId,
                  productId: campaign.productId ?? '',
                  name: campaign.name,
                  description: campaign.description ?? '',
                  objective: campaign.objective,
                  channel: campaign.channel,
                  campaignType: campaign.campaignType,
                  startDate: campaign.startDate,
                  endDate: campaign.endDate,
                  totalBudget: campaign.totalBudget,
                  dailyBudget: campaign.dailyBudget ?? '',
                  targetAudience: campaign.targetAudience ?? '',
                  targetLocation: campaign.targetLocation ?? '',
                  notes: campaign.notes ?? '',
                }}
                submitLabel="Save Changes"
                cancelHref={`/campaigns/${campaignId}`}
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
