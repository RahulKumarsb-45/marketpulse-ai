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
  BusinessForm,
  type BusinessFormValues,
} from '@/features/businesses/business-form';
import { api, ApiClientError } from '@/lib/api-client';
import type { Business } from '@/types/api';

export default function EditBusinessPage() {
  const params = useParams<{ businessId: string }>();
  const businessId = params.businessId;
  const router = useRouter();
  const { showToast } = useToast();

  const [business, setBusiness] = React.useState<Business | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const loadBusiness = React.useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await api.businesses.get(businessId);
      setBusiness(res.business);
    } catch (err) {
      setLoadError(
        err instanceof ApiClientError ? err.message : 'Failed to load business',
      );
    } finally {
      setIsLoading(false);
    }
  }, [businessId]);

  React.useEffect(() => {
    void loadBusiness();
  }, [loadBusiness]);

  const handleSubmit = async (values: BusinessFormValues) => {
    setServerError(null);
    setIsSubmitting(true);
    try {
      await api.businesses.update(businessId, {
        ...values,
        description: values.description || null,
      });
      showToast('Business updated');
      router.push(`/businesses/${businessId}`);
    } catch (err) {
      setServerError(
        err instanceof ApiClientError ? err.message : 'Failed to update business',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href={`/businesses/${businessId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Business Details
        </Link>

        {isLoading ? (
          <PageLoading label="Loading business..." />
        ) : loadError || !business ? (
          <ErrorState message={loadError || 'Business not found'} onRetry={loadBusiness} />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Edit Business</CardTitle>
              <CardDescription>Update profile details for {business.name}.</CardDescription>
            </CardHeader>
            <CardContent>
              <BusinessForm
                initialValues={{
                  name: business.name,
                  industry: business.industry,
                  description: business.description ?? '',
                  country: business.country,
                  currency: business.currency,
                  timezone: business.timezone,
                }}
                submitLabel="Save Changes"
                cancelHref={`/businesses/${businessId}`}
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
