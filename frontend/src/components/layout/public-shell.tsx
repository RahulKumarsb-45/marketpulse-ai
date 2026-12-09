'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { BrandHomeLink } from '@/components/layout/brand-home-link';
import { Button } from '@/components/ui/button';
import { GlobalBackButton, recordInAppRoute } from '@/components/ui/global-back-button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { HowItsCalculatedFooter } from '@/features/methodology/how-its-calculated-footer';
import { useAuth } from '@/features/auth/auth-context';
import { cn } from '@/lib/utils';

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    recordInAppRoute(pathname);
    setMobileMenuOpen(false);
  }, [pathname]);

  const showGlobalBack = pathname === '/simulator' || pathname === '/demo-businesses';

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-card/85 backdrop-blur-md print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-8">
          <div className="flex min-w-0 items-center lg:justify-self-start">
            <BrandHomeLink />
          </div>

          <nav
            aria-label="Public navigation"
            className="hidden items-center justify-center gap-0.5 lg:flex lg:justify-self-center"
          >
            <Link
              href="/simulator"
              className={cn(
                'whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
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
                'whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
                pathname.startsWith('/demo-businesses')
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground',
              )}
            >
              Demo Businesses
            </Link>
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

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 lg:justify-self-end">
            <ThemeToggle />
            <div className="hidden items-center gap-2 lg:flex">
              {user ? (
                <Link href="/dashboard">
                  <Button size="sm">Open Dashboard</Button>
                </Link>
              ) : (
                <>
                  <Link href="/login">
                    <Button variant="ghost" size="sm" className="px-3">
                      Login
                    </Button>
                  </Link>
                  <Link href="/register">
                    <Button size="sm" className="px-3">
                      Create Account
                    </Button>
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border bg-card text-foreground transition-colors hover:bg-accent lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile public navigation"
            className="border-t bg-card px-4 py-3 lg:hidden"
          >
            <div className="flex flex-col gap-1.5">
              <Link
                href="/simulator"
                className={cn(
                  'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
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
                  'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  pathname.startsWith('/demo-businesses')
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                Demo Businesses
              </Link>
              <Link
                href="/about"
                className={cn(
                  'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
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
                  'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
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
                  'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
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
                  'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  pathname.startsWith('/methodology')
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                How It’s Calculated
              </Link>
              <div className="mt-2 flex flex-col gap-2 border-t pt-3">
                {user ? (
                  <Link href="/dashboard">
                    <Button size="sm" className="w-full">
                      Open Dashboard
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link href="/login">
                      <Button variant="outline" size="sm" className="w-full">
                        Login
                      </Button>
                    </Link>
                    <Link href="/register">
                      <Button size="sm" className="w-full">
                        Create Account
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {showGlobalBack && (
          <div className="mb-4 print:hidden">
            <GlobalBackButton fallbackHref="/" />
          </div>
        )}
        {children}
        <HowItsCalculatedFooter />
      </main>
    </div>
  );
}
