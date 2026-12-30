import { cn } from '@/utils/cn';

export default function EmptyState({
  icon: Icon,
  title,
  description,
  action = null,
  className,
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-surface/40 px-6 py-10 text-center',
        className
      )}
    >
      {Icon && (
        <div className="mb-4 inline-flex size-12 items-center justify-center rounded-2xl border border-border/70 bg-surface-elevated text-muted-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
          <Icon className="size-5" aria-hidden="true" />
        </div>
      )}

      <h3 className="text-base font-semibold tracking-tight text-foreground">
        {title}
      </h3>

      {description && (
        <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
