'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  BookOpen,
  Building2,
  Calculator,
  FlaskConical,
  GitCompare,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { BrandHomeLink } from '@/components/layout/brand-home-link';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu } from '@/components/ui/dropdown';
import { GlobalBackButton, recordInAppRoute } from '@/components/ui/global-back-button';
import { PageLoading } from '@/components/ui/spinner';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { HowItsCalculatedFooter } from '@/features/methodology/how-its-calculated-footer';
import { useAuth } from '@/features/auth/auth-context';
import { OnboardingBanner } from '@/features/onboarding/onboarding-banner';
import { useWorkspace } from '@/features/workspaces/workspace-context';
import { cn } from '@/lib/utils';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, isLoading: authLoading, logout } = useAuth();
  const { workspaces, activeWorkspace, selectWorkspace } = useWorkspace();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      setCollapsed(window.localStorage.getItem('mp_sidebar_collapsed') === '1');
    }
  }, []);

  React.useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    }
  }, [authLoading, user, router]);

  React.useEffect(() => {
    recordInAppRoute(pathname);
  }, [pathname]);

  const showGlobalBack =
    pathname === '/workspaces' ||
    pathname === '/businesses' ||
    pathname === '/campaigns' ||
    pathname === '/experiments' ||
    pathname === '/settings' ||
    pathname.startsWith('/analytics') ||
    pathname.startsWith('/ai-analyst');

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <PageLoading label="Verifying session..." />
      </div>
    );
  }

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('mp_sidebar_collapsed', next ? '1' : '0');
      }
      return next;
    });
  };

  const navGroups = [
    {
      label: 'Overview',
      items: [
        {
          href: '/dashboard',
          label: 'Dashboard',
          icon: LayoutDashboard,
          active: pathname === '/dashboard',
        },
      ],
    },
    {
      label: 'Workspace',
      items: [
        {
          href: '/workspaces',
          label: 'Workspaces',
          icon: Layers,
          active: pathname.startsWith('/workspaces'),
        },
        {
          href: '/businesses',
          label: 'Businesses',
          icon: Building2,
          active: pathname.startsWith('/businesses'),
        },
      ],
    },
    {
      label: 'Marketing & BI',
      items: [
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
          href: '/analytics/overview',
          label: 'Analytics & BI',
          icon: BarChart3,
          active: pathname.startsWith('/analytics'),
        },
      ],
    },
    {
      label: 'Intelligence',
      items: [
        {
          href: '/experiments',
          label: 'Experiment Lab',
          icon: FlaskConical,
          active: pathname.startsWith('/experiments'),
        },
        {
          href: '/ai-analyst/overview',
          label: 'AI Analyst',
          icon: Sparkles,
          active: pathname.startsWith('/ai-analyst'),
        },
        {
          href: '/methodology',
          label: 'How It’s Calculated',
          icon: BookOpen,
          active: pathname.startsWith('/methodology'),
        },
      ],
    },
    {
      label: 'Tools & Account',
      items: [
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
        {
          href: '/settings',
          label: 'Account Settings',
          icon: Settings,
          active: pathname.startsWith('/settings'),
        },
      ],
    },
  ];

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b bg-card/90 px-3 backdrop-blur-md lg:hidden print:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Menu className="h-5 w-5" />
          </button>
          <BrandHomeLink compactMobile />
          {activeWorkspace && (
            <Badge variant="outline" className="hidden max-w-[120px] truncate sm:inline-flex">
              {activeWorkspace.name}
            </Badge>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <ThemeToggle />
          <DropdownMenu
            triggerLabel={user.name}
            items={[
              { label: 'Workspaces', onClick: () => router.push('/workspaces') },
              { label: 'Account Settings', onClick: () => router.push('/settings') },
              { label: 'Sign out', onClick: handleLogout, destructive: true },
            ]}
          />
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r bg-card p-4 shadow-elevated">
            <div className="flex items-center justify-between border-b pb-3">
              <BrandHomeLink onClick={() => setMobileMenuOpen(false)} />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1 text-muted-foreground hover:bg-accent"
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
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
                >
                  {workspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <nav className="mt-5 flex-1 space-y-5 overflow-y-auto pr-1">
              {navGroups.map((group) => (
                <div key={group.label} className="space-y-1">
                  <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {group.label}
                  </p>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                          item.active
                            ? 'bg-primary/10 text-primary'
                            : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex items-center gap-2.5 rounded-lg border-t px-3 pt-3 pb-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </aside>
        </div>
      )}

      <div className="flex min-h-screen">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={cn(
            'hidden shrink-0 flex-col border-r bg-card transition-all duration-200 lg:flex print:hidden',
            collapsed ? 'w-[72px]' : 'w-64',
          )}
        >
          <div className="flex h-16 items-center justify-between border-b px-4">
            <BrandHomeLink collapsed={collapsed} />
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>

          {!collapsed && (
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
                  className="mt-2 h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring"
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
                  className="mt-2 flex items-center justify-center gap-1.5 rounded-lg border border-dashed py-2 text-xs font-medium text-primary hover:bg-primary/5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Workspace
                </Link>
              )}
            </div>
          )}

          <nav className="flex-1 space-y-5 overflow-y-auto p-3">
            {navGroups.map((group) => (
              <div key={group.label} className="space-y-1">
                {!collapsed && (
                  <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {group.label}
                  </p>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={collapsed ? item.label : undefined}
                      aria-label={collapsed ? item.label : undefined}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        collapsed && 'justify-center px-2',
                        item.active
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="border-t p-3">
            {!collapsed && (
              <div className="mb-2 rounded-lg bg-surface px-3 py-2">
                <p className="truncate text-sm font-medium">{user.name}</p>
                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              title={collapsed ? 'Sign out' : undefined}
              className={cn(
                'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive',
                collapsed && 'justify-center',
              )}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Sign out</span>}
            </button>
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Desktop Top Utility Bar */}
          <header className="hidden h-16 grid-cols-[1fr_auto_1fr] items-center gap-4 border-b bg-card/80 px-6 backdrop-blur-md lg:grid xl:px-8 print:hidden">
            <div className="flex min-w-0 items-center gap-3 justify-self-start text-sm">
              {activeWorkspace ? (
                <div className="flex min-w-0 items-center gap-2">
                  <span className="shrink-0 text-xs text-muted-foreground">Workspace:</span>
                  <Badge variant="outline" className="max-w-[160px] truncate font-medium">
                    {activeWorkspace.name}
                  </Badge>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">No workspace selected</span>
              )}
            </div>
            <nav
              aria-label="Header navigation"
              className="flex items-center justify-center gap-1.5 justify-self-center"
            >
              <Link
                href="/about"
                className={cn(
                  'whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
                  pathname.startsWith('/about')
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                About
              </Link>
              <Link
                href="/pricing"
                className={cn(
                  'whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
                  pathname.startsWith('/pricing')
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                Pricing
              </Link>
              <Link
                href="/contact"
                className={cn(
                  'whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
                  pathname.startsWith('/contact')
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                Contact
              </Link>
              <Link
                href="/methodology"
                className={cn(
                  'whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
                  pathname.startsWith('/methodology')
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                How It’s Calculated
              </Link>
            </nav>
            <div className="flex items-center gap-2.5 justify-self-end">
              <ThemeToggle />
              <DropdownMenu
                triggerLabel={user.name}
                items={[
                  { label: 'Workspaces', onClick: () => router.push('/workspaces') },
                  { label: 'Account Settings', onClick: () => router.push('/settings') },
                  { label: 'Sign out', onClick: handleLogout, destructive: true },
                ]}
              />
            </div>
          </header>

          <main className="min-w-0 flex-1">
            <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
              {showGlobalBack && (
                <div className="mb-4 print:hidden">
                  <GlobalBackButton
                    fallbackHref={
                      pathname === '/workspaces'
                        ? activeWorkspace
                          ? '/dashboard'
                          : '/'
                        : activeWorkspace
                          ? '/dashboard'
                          : '/workspaces'
                    }
                  />
                </div>
              )}
              <OnboardingBanner />
              {children}
              <HowItsCalculatedFooter />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
