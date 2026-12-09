'use client';

import * as React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { type ThemePreference, useTheme } from '@/features/theme/theme-context';
import { cn } from '@/lib/utils';

export function ThemeToggle({
  variant = 'compact',
  className,
}: {
  variant?: 'compact' | 'segmented';
  className?: string;
}) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (variant === 'segmented') {
    const options: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
      { value: 'light', label: 'Light', icon: Sun },
      { value: 'dark', label: 'Dark', icon: Moon },
      { value: 'system', label: 'System', icon: Monitor },
    ];
    return (
      <div
        role="radiogroup"
        aria-label="Theme preference"
        className={cn(
          'inline-flex rounded-lg border bg-surface p-1',
          className,
        )}
      >
        {options.map((opt) => {
          const Icon = opt.icon;
          const active = mounted && theme === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(opt.value)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all',
                active
                  ? 'bg-card text-foreground shadow-soft'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const nextTheme: ThemePreference =
    !mounted ? 'dark' : resolvedTheme === 'dark' ? 'light' : 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(nextTheme)}
      aria-label={
        mounted
          ? `Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} mode`
          : 'Toggle theme'
      }
      title={
        mounted
          ? `Theme: ${theme} (${resolvedTheme}) — click to switch`
          : 'Toggle theme'
      }
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-lg border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
    >
      {mounted && resolvedTheme === 'dark' ? (
        <Sun className="h-4 w-4 text-amber-400" />
      ) : (
        <Moon className="h-4 w-4" />
      )}
    </button>
  );
}
