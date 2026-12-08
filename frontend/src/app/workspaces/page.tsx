'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Layers, Plus, ArrowRight, Pencil } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { PageLoading } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { api, ApiClientError } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
import type { Workspace, WorkspaceType } from '@/types/api';

export default function WorkspacesPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const {
    workspaces,
    activeWorkspace,
    isLoading,
    error,
    refreshWorkspaces,
    selectWorkspace,
  } = useWorkspace();

  const [editing, setEditing] = React.useState<Workspace | null>(null);
  const [editName, setEditName] = React.useState('');
  const [editType, setEditType] = React.useState<WorkspaceType>('INDIVIDUAL');
  const [editDesc, setEditDesc] = React.useState('');
  const [editError, setEditError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const openEditDialog = (ws: Workspace) => {
    setEditing(ws);
    setEditName(ws.name);
    setEditType(ws.type);
    setEditDesc(ws.description || '');
    setEditError(null);
  };

  const handleSaveWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editName.trim().length < 2) {
      setEditError('Workspace name must be at least 2 characters');
      return;
    }

    setIsSaving(true);
    setEditError(null);
    try {
      await api.workspaces.update(editing.id, {
        name: editName.trim(),
        type: editType,
        description: editDesc.trim() || null,
      });
      await refreshWorkspaces();
      showToast('Workspace updated');
      setEditing(null);
    } catch (err) {
      setEditError(
        err instanceof ApiClientError ? err.message : 'Failed to update workspace',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Workspaces</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Select an active workspace or create a new one for your business or agency.
            </p>
          </div>
          <Link href="/workspaces/new">
            <Button>
              <Plus className="h-4 w-4" />
              New Workspace
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <PageLoading label="Loading workspaces..." />
        ) : error ? (
          <ErrorState message={error} onRetry={refreshWorkspaces} />
        ) : workspaces.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No workspaces yet"
            description="Create your first workspace to organize your businesses and products."
            action={
              <Link href="/workspaces/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  Create Workspace
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {workspaces.map((ws) => {
              const isActive = activeWorkspace?.id === ws.id;
              return (
                <Card
                  key={ws.id}
                  className={isActive ? 'border-primary ring-1 ring-primary' : ''}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">{ws.name}</CardTitle>
                        <CardDescription className="mt-1">
                          {ws.type === 'AGENCY' ? 'Agency Workspace' : 'Individual Business'}
                        </CardDescription>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {isActive && <Badge variant="default">Active</Badge>}
                        <Badge variant="secondary">{ws.role}</Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="line-clamp-2 min-h-[40px] text-sm text-muted-foreground">
                      {ws.description || 'No description provided.'}
                    </p>

                    <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                      <span>{ws._count?.businesses ?? 0} businesses</span>
                      <span>Created {formatDate(ws.createdAt)}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant={isActive ? 'secondary' : 'default'}
                        size="sm"
                        className="flex-1"
                        onClick={() => {
                          selectWorkspace(ws.id);
                          router.push('/businesses');
                        }}
                      >
                        {isActive ? 'Open Businesses' : 'Select & Open'}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                      {(ws.role === 'OWNER' || ws.role === 'ADMIN') && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label={`Edit ${ws.name}`}
                          onClick={() => openEditDialog(ws)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Workspace"
        description="Update workspace details and classification."
      >
        <form onSubmit={handleSaveWorkspace} className="space-y-4">
          <FormField id="edit-ws-name" label="Workspace name" required error={editError ?? undefined}>
            <Input
              id="edit-ws-name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
          </FormField>

          <FormField id="edit-ws-type" label="Workspace type" required>
            <Select
              id="edit-ws-type"
              value={editType}
              onChange={(e) => setEditType(e.target.value as WorkspaceType)}
            >
              <option value="INDIVIDUAL">Individual Business</option>
              <option value="AGENCY">Agency</option>
            </Select>
          </FormField>

          <FormField id="edit-ws-desc" label="Description">
            <Textarea
              id="edit-ws-desc"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              placeholder="Optional summary of this workspace"
            />
          </FormField>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSaving}>
              Save changes
            </Button>
          </div>
        </form>
      </Dialog>
    </AppShell>
  );
}
