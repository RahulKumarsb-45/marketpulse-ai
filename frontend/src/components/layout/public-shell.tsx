'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity } from 'lucide-react';
import { useAuth } from '@/features/auth/auth-context';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-card print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/simulator" className="flex items-center gap-2 font-semibold">
              <Activity className="h-5 w-5 text-primary" />
              <span className="text-base tracking-tight">MarketPulse AI</span>
            </Link>
            <nav className="hidden items-center gap-1 sm:flex">
              <Link
                href="/simulator"
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                  pathname.startsWith('/simulator')
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                Investment Simulator
              </Link>
              <Link
                href="/demo-businesses"
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                  pathname.startsWith('/demo-businesses')
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                Demo Businesses
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <Link href="/workspaces">
                <Button size="sm">Open Workspace</Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
        <div className="flex border-t px-4 py-2 sm:hidden">
          <Link
            href="/simulator"
            className={cn(
              'flex-1 rounded-md py-1 text-center text-xs font-medium',
              pathname.startsWith('/simulator')
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground',
            )}
          >
            Simulator
          </Link>
          <Link
            href="/demo-businesses"
            className={cn(
              'flex-1 rounded-md py-1 text-center text-xs font-medium',
              pathname.startsWith('/demo-businesses')
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground',
            )}
          >
            Demo Businesses
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
