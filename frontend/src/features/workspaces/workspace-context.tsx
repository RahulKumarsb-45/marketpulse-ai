'use client';

import * as React from 'react';
import { api } from '@/lib/api-client';
import { useAuth } from '@/features/auth/auth-context';
import type { Workspace } from '@/types/api';

interface WorkspaceContextValue {
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  isLoading: boolean;
  error: string | null;
  refreshWorkspaces: () => Promise<Workspace[]>;
  selectWorkspace: (workspaceId: string) => void;
}

const WorkspaceContext = React.createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = React.useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const refreshWorkspaces = React.useCallback(async (): Promise<Workspace[]> => {
    if (!user) {
      setWorkspaces([]);
      setActiveWorkspaceId(null);
      return [];
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await api.workspaces.list();
      setWorkspaces(res.workspaces);
      setActiveWorkspaceId((prev) => {
        if (prev && res.workspaces.some((w) => w.id === prev)) {
          return prev;
        }
        return res.workspaces[0]?.id ?? null;
      });
      return res.workspaces;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workspaces');
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  React.useEffect(() => {
    void refreshWorkspaces();
  }, [refreshWorkspaces]);

  const selectWorkspace = React.useCallback((workspaceId: string) => {
    setActiveWorkspaceId(workspaceId);
  }, []);

  const activeWorkspace = React.useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) ?? null,
    [workspaces, activeWorkspaceId],
  );

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        isLoading,
        error,
        refreshWorkspaces,
        selectWorkspace,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = React.useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return ctx;
}
