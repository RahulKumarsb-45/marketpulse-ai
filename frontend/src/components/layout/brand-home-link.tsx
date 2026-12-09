'use client';

import Link from 'next/link';
import { Activity } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BrandHomeLinkProps {
  collapsed?: boolean;
  compactMobile?: boolean;
  onClick?: () => void;
  className?: string;
}

export function BrandHomeLink({
  collapsed = false,
  compactMobile = false,
  onClick,
  className,
}: BrandHomeLinkProps) {
  return (
    <Link
      href="/"
      onClick={onClick}
      aria-label="MarketPulse AI home"
      className={cn(
        'inline-flex shrink-0 items-center gap-2.5 rounded-lg font-semibold text-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        collapsed && 'justify-center',
        className,
      )}
    >
      <span
        className={cn(
          'flex shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-violet-accent text-white shadow-soft',
          compactMobile ? 'h-7 w-7' : 'h-8 w-8',
        )}
      >
        <Activity className="h-4 w-4" aria-hidden="true" />
      </span>
      {!collapsed && (
        <span
          className={cn(
            'truncate tracking-tight',
            compactMobile ? 'text-sm' : 'text-base',
          )}
        >
          {compactMobile ? 'MarketPulse' : 'MarketPulse AI'}
        </span>
      )}
    </Link>
  );
}
