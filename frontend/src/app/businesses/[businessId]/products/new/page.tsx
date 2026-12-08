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
  ProductForm,
  type ProductFormValues,
} from '@/features/products/product-form';
import { api, ApiClientError } from '@/lib/api-client';
import type { Business } from '@/types/api';

export default function NewProductPage() {
  const params = useParams<{ businessId: string }>();
  const businessId = params.businessId;
  const router = useRouter();
  const { showToast } = useToast();

  const [business, setBusiness] = React.useState<Business | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    api.businesses
      .get(businessId)
      .then((res) => {
        if (active) setBusiness(res.business);
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            err instanceof ApiClientError ? err.message : 'Failed to load business',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [businessId]);

  const handleSubmit = async (values: ProductFormValues) => {
    setServerError(null);
    setIsSubmitting(true);
    try {
      await api.products.create(businessId, {
        ...values,
        description: values.description || null,
      });
      showToast('Product/service added');
      router.push(`/businesses/${businessId}`);
    } catch (err) {
      setServerError(
        err instanceof ApiClientError ? err.message : 'Failed to add product/service',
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
          Back to {business?.name || 'Business'}
        </Link>

        {isLoading ? (
          <PageLoading label="Loading business..." />
        ) : loadError || !business ? (
          <ErrorState message={loadError || 'Business not found'} />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Add Product or Service</CardTitle>
              <CardDescription>
                Create a new offering for <strong>{business.name}</strong>.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ProductForm
                defaultCurrency={business.currency}
                submitLabel="Add Item"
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
