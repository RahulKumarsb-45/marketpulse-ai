'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import {
  BusinessForm,
  type BusinessFormValues,
} from '@/features/businesses/business-form';
import { UpgradePrompt } from '@/features/subscriptions/upgrade-prompt';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api, ApiClientError } from '@/lib/api-client';

export default function NewBusinessPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { activeWorkspace } = useWorkspace();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [limitError, setLimitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async (values: BusinessFormValues) => {
    if (!activeWorkspace) return;
    setServerError(null);
    setLimitError(null);
    setIsSubmitting(true);
    try {
      const res = await api.businesses.create(activeWorkspace.id, {
        ...values,
        description: values.description || null,
      });
      showToast('Business created');
      router.push(`/businesses/${res.business.id}`);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'PLAN_LIMIT_REACHED') {
        setLimitError(err.message);
      } else {
        setServerError(
          err instanceof ApiClientError ? err.message : 'Failed to create business',
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href="/businesses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Businesses
        </Link>

        {!activeWorkspace ? (
          <EmptyState
            title="No active workspace"
            description="Select or create a workspace before creating a business."
            action={
              <Link href="/workspaces">
                <Button>Go to Workspaces</Button>
              </Link>
            }
          />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Create Business</CardTitle>
              <CardDescription>
                Adding business under workspace <strong>{activeWorkspace.name}</strong>.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {limitError && (
                <UpgradePrompt
                  title="Business Profile Limit Reached"
                  message={limitError}
                />
              )}
              <BusinessForm
                submitLabel="Create Business"
                cancelHref="/businesses"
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
