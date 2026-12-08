'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { z } from 'zod';
import { AppShell } from '@/components/layout/app-shell';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api, ApiClientError } from '@/lib/api-client';
import type { WorkspaceType } from '@/types/api';

const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2, 'Workspace name must be at least 2 characters').max(100),
  type: z.enum(['INDIVIDUAL', 'AGENCY']),
  description: z.string().trim().max(500).optional(),
});

export default function NewWorkspacePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { refreshWorkspaces, selectWorkspace } = useWorkspace();

  const [name, setName] = React.useState('');
  const [type, setType] = React.useState<WorkspaceType>('INDIVIDUAL');
  const [description, setDescription] = React.useState('');
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setServerError(null);

    const parsed = createWorkspaceSchema.safeParse({ name, type, description });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || '');
        if (key && !errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.workspaces.create({
        name: parsed.data.name,
        type: parsed.data.type,
        description: parsed.data.description || null,
      });
      await refreshWorkspaces();
      selectWorkspace(res.workspace.id);
      showToast('Workspace created');
      router.push('/businesses');
    } catch (err) {
      setServerError(
        err instanceof ApiClientError ? err.message : 'Failed to create workspace',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          href="/workspaces"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Workspaces
        </Link>

        <Card>
          <CardHeader>
            <CardTitle>Create Workspace</CardTitle>
            <CardDescription>
              A workspace isolates your businesses, products, and team permissions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {serverError && <Alert variant="error">{serverError}</Alert>}

              <FormField
                id="ws-name"
                label="Workspace name"
                required
                error={fieldErrors.name}
              >
                <Input
                  id="ws-name"
                  placeholder="e.g., Acme Retail Group"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  error={fieldErrors.name}
                />
              </FormField>

              <FormField
                id="ws-type"
                label="Workspace type"
                required
                hint="Choose Agency if you manage multiple client brands."
                error={fieldErrors.type}
              >
                <Select
                  id="ws-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as WorkspaceType)}
                >
                  <option value="INDIVIDUAL">Individual Business</option>
                  <option value="AGENCY">Agency Workspace</option>
                </Select>
              </FormField>

              <FormField
                id="ws-description"
                label="Description"
                error={fieldErrors.description}
              >
                <Textarea
                  id="ws-description"
                  placeholder="Optional notes about this workspace"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </FormField>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <Link href="/workspaces">
                  <Button type="button" variant="outline" className="w-full sm:w-auto">
                    Cancel
                  </Button>
                </Link>
                <Button type="submit" isLoading={isSubmitting}>
                  Create Workspace
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
