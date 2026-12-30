import { cn } from '@/utils/cn';

export function Skeleton({ className, ...props }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-lg bg-surface-elevated/90',
        className
      )}
      {...props}
    />
  );
}

export function SkeletonCard({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'rounded-2xl border border-border/60 bg-surface/80 p-4 space-y-3',
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <Skeleton className="h-2 w-full rounded-full" />
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-4 w-20" />
      </div>
    </div>
  );
}

export function SkeletonRow({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex items-center justify-between gap-4 border-b border-border/50 px-4 py-3.5 last:border-b-0',
        className
      )}
    >
      <div className="space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-20" />
      </div>
      <Skeleton className="h-5 w-20" />
    </div>
  );
}
