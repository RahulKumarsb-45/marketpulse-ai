'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

const TRAIL_STORAGE_KEY = 'mp_nav_trail';

export function recordInAppRoute(path: string) {
  if (typeof window === 'undefined' || !path) return;
  try {
    const raw = window.sessionStorage.getItem(TRAIL_STORAGE_KEY);
    const trail: string[] = raw ? JSON.parse(raw) : [];
    if (trail[trail.length - 1] !== path) {
      trail.push(path);
      if (trail.length > 20) trail.shift();
      window.sessionStorage.setItem(TRAIL_STORAGE_KEY, JSON.stringify(trail));
    }
  } catch {
    // Ignore storage errors
  }
}

interface GlobalBackButtonProps {
  fallbackHref: string;
  label?: string;
  className?: string;
}

export function GlobalBackButton({
  fallbackHref,
  label = 'Back',
  className,
}: GlobalBackButtonProps) {
  const router = useRouter();
  const pathname = usePathname();

  const handleBack = () => {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.sessionStorage.getItem(TRAIL_STORAGE_KEY);
        const trail: string[] = raw ? JSON.parse(raw) : [];
        if (trail.length > 1) {
          trail.pop();
          window.sessionStorage.setItem(TRAIL_STORAGE_KEY, JSON.stringify(trail));
          router.back();
          return;
        }
      } catch {
        // Fallback below
      }

      if (
        window.history.length > 1 &&
        document.referrer.startsWith(window.location.origin)
      ) {
        router.back();
        return;
      }
    }

    const safeFallback = pathname === fallbackHref ? '/' : fallbackHref;
    router.push(safeFallback);
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="Go back"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-muted-foreground shadow-soft transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        className,
      )}
    >
      <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
