import { cn } from '@/lib/utils';

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn(
        'inline-block h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent',
        className,
      )}
    />
  );
}

export function PageLoading({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
      <Spinner className="h-6 w-6" />
      <p>{label}</p>
    </div>
  );
}
