'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Pencil, Plus, Trash2, Package } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageLoading } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/components/ui/toast';
import { api, ApiClientError } from '@/lib/api-client';
import { formatDate, formatMoney } from '@/lib/utils';
import type { Business, Product } from '@/types/api';

export default function BusinessDetailPage() {
  const params = useParams<{ businessId: string }>();
  const businessId = params.businessId;
  const router = useRouter();
  const { showToast } = useToast();

  const [business, setBusiness] = React.useState<Business | null>(null);
  const [products, setProducts] = React.useState<Product[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [confirmDeleteBiz, setConfirmDeleteBiz] = React.useState(false);
  const [isDeletingBiz, setIsDeletingBiz] = React.useState(false);

  const [productToDelete, setProductToDelete] = React.useState<Product | null>(null);
  const [isDeletingProduct, setIsDeletingProduct] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [bizRes, prodRes] = await Promise.all([
        api.businesses.get(businessId),
        api.products.list(businessId),
      ]);
      setBusiness(bizRes.business);
      setProducts(prodRes.products);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to load business details',
      );
    } finally {
      setIsLoading(false);
    }
  }, [businessId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleDeleteBusiness = async () => {
    setIsDeletingBiz(true);
    try {
      await api.businesses.delete(businessId);
      showToast('Business deleted');
      router.push('/businesses');
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to delete business',
        'error',
      );
      setConfirmDeleteBiz(false);
    } finally {
      setIsDeletingBiz(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!productToDelete) return;
    setIsDeletingProduct(true);
    try {
      await api.products.delete(productToDelete.id);
      setProducts((prev) => prev.filter((p) => p.id !== productToDelete.id));
      showToast('Item deleted');
      setProductToDelete(null);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to delete item',
        'error',
      );
    } finally {
      setIsDeletingProduct(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Link
          href="/businesses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Businesses
        </Link>

        {isLoading ? (
          <PageLoading label="Loading business..." />
        ) : error || !business ? (
          <ErrorState
            message={error || 'Business not found'}
            onRetry={loadData}
          />
        ) : (
          <>
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-2xl">{business.name}</CardTitle>
                      <Badge>{business.industry}</Badge>
                      <Badge variant="outline">{business.currency}</Badge>
                    </div>
                    <CardDescription className="mt-2">
                      {business.description || 'No description provided.'}
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/businesses/${business.id}/edit`}>
                      <Button variant="outline" size="sm">
                        <Pencil className="h-3.5 w-3.5" />
                        Edit Business
                      </Button>
                    </Link>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setConfirmDeleteBiz(true)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-4 border-t pt-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-muted-foreground">Country</dt>
                    <dd className="mt-0.5 font-medium">{business.country}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Timezone</dt>
                    <dd className="mt-0.5 font-medium">{business.timezone}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Created</dt>
                    <dd className="mt-0.5 font-medium">{formatDate(business.createdAt)}</dd>
                  </div>
                </dl>
              </CardContent>
            </Card>

            {/* Products & Services Section */}
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">
                    Products & Services
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Catalog of offerings associated with {business.name}.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link href={`/businesses/${business.id}/products`}>
                    <Button variant="outline" size="sm">
                      Full Catalog View
                    </Button>
                  </Link>
                  <Link href={`/businesses/${business.id}/products/new`}>
                    <Button size="sm">
                      <Plus className="h-4 w-4" />
                      Add Product / Service
                    </Button>
                  </Link>
                </div>
              </div>

              {products.length === 0 ? (
                <EmptyState
                  icon={Package}
                  title="No products or services yet"
                  description="Add your first product or service to define pricing and basic cost."
                  action={
                    <Link href={`/businesses/${business.id}/products/new`}>
                      <Button size="sm">
                        <Plus className="h-4 w-4" />
                        Add Product / Service
                      </Button>
                    </Link>
                  }
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Selling Price</TableHead>
                      <TableHead>Basic Cost</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div className="font-medium">{item.name}</div>
                          {item.description && (
                            <div className="max-w-xs truncate text-xs text-muted-foreground">
                              {item.description}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{item.type}</Badge>
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(item.sellingPrice, item.currency)}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatMoney(item.basicCost, item.currency)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/businesses/${business.id}/products/${item.id}/edit`}
                            >
                              <Button variant="outline" size="sm">
                                Edit
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Delete ${item.name}`}
                              className="text-destructive hover:bg-red-50 hover:text-destructive"
                              onClick={() => setProductToDelete(item)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmDeleteBiz}
        onClose={() => setConfirmDeleteBiz(false)}
        onConfirm={handleDeleteBusiness}
        title="Delete business?"
        description={
          products.length > 0
            ? 'This business still has products or services. You must remove them before deleting the business.'
            : 'This action permanently deletes the business record. This cannot be undone.'
        }
        confirmLabel="Delete Business"
        isLoading={isDeletingBiz}
      />

      <ConfirmDialog
        open={Boolean(productToDelete)}
        onClose={() => setProductToDelete(null)}
        onConfirm={handleDeleteProduct}
        title="Delete item?"
        description={`Are you sure you want to delete "${productToDelete?.name}"?`}
        confirmLabel="Delete Item"
        isLoading={isDeletingProduct}
      />
    </AppShell>
  );
}
