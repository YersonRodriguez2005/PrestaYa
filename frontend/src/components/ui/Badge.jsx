import { cn } from '@/utils/cn';

const VARIANT_CLASSES = {
  neutral: 'bg-foreground/[0.06] text-muted-foreground ring-border/80',
  primary: 'bg-primary/10 text-primary ring-primary/25',
  success: 'bg-primary/10 text-primary ring-primary/25',
  warning: 'bg-warning/10 text-warning ring-warning/25',
  danger: 'bg-destructive/10 text-destructive ring-destructive/25',
  info: 'bg-info/10 text-info ring-info/25',
};

export default function Badge({
  children,
  variant = 'neutral',
  dot = false,
  className,
  ...props
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral,
        className
      )}
      {...props}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}
