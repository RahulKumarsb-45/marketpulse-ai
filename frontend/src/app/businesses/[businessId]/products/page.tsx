'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Package, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

export default function BusinessProductsPage() {
  const params = useParams<{ businessId: string }>();
  const businessId = params.businessId;
  const { showToast } = useToast();

  const [business, setBusiness] = React.useState<Business | null>(null);
  const [products, setProducts] = React.useState<Product[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [productToDelete, setProductToDelete] = React.useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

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
        err instanceof ApiClientError ? err.message : 'Failed to load catalog',
      );
    } finally {
      setIsLoading(false);
    }
  }, [businessId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleDelete = async () => {
    if (!productToDelete) return;
    setIsDeleting(true);
    try {
      await api.products.delete(productToDelete.id);
      setProducts((prev) => prev.filter((p) => p.id !== productToDelete.id));
      showToast('Item deleted');
      setProductToDelete(null);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Failed to delete item',
        'error',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Link
          href={`/businesses/${businessId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {business?.name || 'Business'}
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Products & Services
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {business ? `Catalog for ${business.name}` : 'Manage catalog items'}
            </p>
          </div>
          <Link href={`/businesses/${businessId}/products/new`}>
            <Button>
              <Plus className="h-4 w-4" />
              Add Product / Service
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <PageLoading label="Loading catalog..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : products.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No products or services found"
            description="Add your first product or service to this business."
            action={
              <Link href={`/businesses/${businessId}/products/new`}>
                <Button>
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
                <TableHead>Category</TableHead>
                <TableHead>Selling Price</TableHead>
                <TableHead>Basic Cost</TableHead>
                <TableHead>Created</TableHead>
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
                  <TableCell className="text-muted-foreground">
                    {formatDate(item.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link href={`/businesses/${businessId}/products/${item.id}/edit`}>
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

      <ConfirmDialog
        open={Boolean(productToDelete)}
        onClose={() => setProductToDelete(null)}
        onConfirm={handleDelete}
        title="Delete item?"
        description={`Are you sure you want to delete "${productToDelete?.name}"?`}
        confirmLabel="Delete"
        isLoading={isDeleting}
      />
    </AppShell>
  );
}
