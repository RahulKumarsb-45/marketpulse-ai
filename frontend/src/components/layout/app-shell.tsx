'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  Layers,
  Menu,
  Settings,
  X,
  LogOut,
  Plus,
  Activity,
  Calculator,
  Store,
  Megaphone,
  GitCompare,
  BarChart3,
  FlaskConical,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/features/auth/auth-context';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { DropdownMenu } from '@/components/ui/dropdown';
import { PageLoading } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, isLoading: authLoading, logout } = useAuth();
  const { workspaces, activeWorkspace, selectWorkspace } = useWorkspace();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    }
  }, [authLoading, user, router]);

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <PageLoading label="Verifying session..." />
      </div>
    );
  }

  const navItems = [
    {
      href: '/businesses',
      label: 'Businesses',
      icon: Building2,
      active: pathname.startsWith('/businesses'),
    },
    {
      href: '/analytics/overview',
      label: 'Analytics & BI',
      icon: BarChart3,
      active: pathname.startsWith('/analytics'),
    },
    {
      href: '/ai-analyst/overview',
      label: 'AI Analyst',
      icon: Sparkles,
      active: pathname.startsWith('/ai-analyst'),
    },
    {
      href: '/experiments',
      label: 'Experiment Lab',
      icon: FlaskConical,
      active: pathname.startsWith('/experiments'),
    },
    {
      href: '/campaigns',
      label: 'Campaigns',
      icon: Megaphone,
      active:
        pathname.startsWith('/campaigns') && !pathname.startsWith('/campaigns/compare'),
    },
    {
      href: '/campaigns/compare',
      label: 'Compare Campaigns',
      icon: GitCompare,
      active: pathname.startsWith('/campaigns/compare'),
    },
    {
      href: '/workspaces',
      label: 'Workspaces',
      icon: Layers,
      active: pathname.startsWith('/workspaces'),
    },
    {
      href: '/settings',
      label: 'Account Settings',
      icon: Settings,
      active: pathname.startsWith('/settings'),
    },
    {
      href: '/simulator',
      label: 'Investment Simulator',
      icon: Calculator,
      active: pathname.startsWith('/simulator'),
    },
    {
      href: '/demo-businesses',
      label: 'Demo Businesses',
      icon: Store,
      active: pathname.startsWith('/demo-businesses'),
    },
  ];

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-card px-4 lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/businesses" className="flex items-center gap-2 font-semibold">
            <Activity className="h-5 w-5 text-primary" />
            <span>MarketPulse AI</span>
          </Link>
        </div>

        <DropdownMenu
          triggerLabel={user.name}
          items={[
            { label: 'Workspaces', onClick: () => router.push('/workspaces') },
            { label: 'Account Settings', onClick: () => router.push('/settings') },
            { label: 'Sign out', onClick: handleLogout, destructive: true },
          ]}
        />
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r bg-card p-4">
            <div className="flex items-center justify-between border-b pb-3">
              <Link
                href="/businesses"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 font-semibold"
              >
                <Activity className="h-5 w-5 text-primary" />
                <span>MarketPulse AI</span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {workspaces.length > 0 && (
              <div className="mt-4 space-y-1.5">
                <label
                  htmlFor="mobile-workspace-select"
                  className="text-xs font-medium uppercase tracking-wider text-muted-foreground"
                >
                  Active Workspace
                </label>
                <select
                  id="mobile-workspace-select"
                  value={activeWorkspace?.id ?? ''}
                  onChange={(e) => {
                    selectWorkspace(e.target.value);
                    setMobileMenuOpen(false);
                  }}
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  {workspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <nav className="mt-6 flex-1 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      item.active
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-destructive hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </aside>
        </div>
      )}

      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r bg-card lg:flex">
          <div className="flex h-16 items-center gap-2.5 border-b px-5">
            <Activity className="h-5 w-5 text-primary" />
            <span className="text-base font-semibold tracking-tight">MarketPulse AI</span>
          </div>

          <div className="border-b p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Workspace
              </span>
              <Link
                href="/workspaces/new"
                title="Create workspace"
                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Plus className="h-3.5 w-3.5" />
              </Link>
            </div>
            {workspaces.length > 0 ? (
              <select
                aria-label="Active workspace"
                value={activeWorkspace?.id ?? ''}
                onChange={(e) => selectWorkspace(e.target.value)}
                className="mt-2 h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm font-medium"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>
            ) : (
              <Link
                href="/workspaces/new"
                className="mt-2 block rounded-md border border-dashed px-3 py-2 text-center text-xs font-medium text-primary hover:bg-accent"
              >
                + Create Workspace
              </Link>
            )}
          </div>

          <nav className="flex-1 space-y-1 p-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    item.active
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="border-t p-4">
            <div className="mb-3 truncate">
              <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-red-50 hover:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
