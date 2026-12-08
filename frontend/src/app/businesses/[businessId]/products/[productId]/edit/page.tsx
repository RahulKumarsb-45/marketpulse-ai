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
import type { Product } from '@/types/api';

export default function EditProductPage() {
  const params = useParams<{ businessId: string; productId: string }>();
  const { businessId, productId } = params;
  const router = useRouter();
  const { showToast } = useToast();

  const [product, setProduct] = React.useState<Product | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    api.products
      .get(productId)
      .then((res) => {
        if (active) setProduct(res.product);
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            err instanceof ApiClientError ? err.message : 'Failed to load item',
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId]);

  const handleSubmit = async (values: ProductFormValues) => {
    setServerError(null);
    setIsSubmitting(true);
    try {
      await api.products.update(productId, {
        ...values,
        description: values.description || null,
      });
      showToast('Item updated');
      router.push(`/businesses/${businessId}`);
    } catch (err) {
      setServerError(
        err instanceof ApiClientError ? err.message : 'Failed to update item',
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
          Back to Business
        </Link>

        {isLoading ? (
          <PageLoading label="Loading item..." />
        ) : loadError || !product ? (
          <ErrorState message={loadError || 'Product or service not found'} />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Edit Product or Service</CardTitle>
              <CardDescription>Update pricing and details for {product.name}.</CardDescription>
            </CardHeader>
            <CardContent>
              <ProductForm
                initialValues={{
                  name: product.name,
                  type: product.type,
                  description: product.description ?? '',
                  sellingPrice: product.sellingPrice,
                  basicCost: product.basicCost,
                  currency: product.currency,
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
