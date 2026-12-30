import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

const VARIANT_CLASSES = {
  primary:
    'bg-primary text-primary-foreground font-semibold shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22)] hover:brightness-110',
  secondary:
    'bg-surface-elevated text-foreground border border-border/80 font-medium shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] hover:border-primary/40 hover:bg-surface-elevated/90',
  outline:
    'bg-transparent text-foreground border border-border/80 font-medium hover:bg-foreground/[0.04] hover:border-border',
  ghost:
    'bg-transparent text-muted-foreground font-medium hover:text-foreground hover:bg-foreground/[0.05]',
  danger:
    'bg-destructive/12 text-destructive border border-destructive/25 font-medium hover:bg-destructive/20',
};

const SIZE_CLASSES = {
  sm: 'h-9 px-3 text-xs rounded-lg',
  md: 'min-h-11 px-4 text-sm rounded-xl',
  lg: 'min-h-12 px-5 text-sm rounded-xl',
  icon: 'min-h-11 min-w-11 p-0 rounded-xl',
};

const Button = forwardRef(function Button(
  {
    className,
    variant = 'primary',
    size = 'md',
    type = 'button',
    isLoading = false,
    disabled = false,
    leftIcon = null,
    rightIcon = null,
    children,
    ...props
  },
  ref
) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={cn(
        'relative inline-flex select-none items-center justify-center whitespace-nowrap transition-all duration-150',
        'active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...props}
    >
      <span
        className={cn(
          'inline-flex items-center justify-center gap-2',
          isLoading && 'invisible'
        )}
      >
        {leftIcon}
        {children}
        {rightIcon}
      </span>

      {isLoading && (
        <span className="absolute inset-0 inline-flex items-center justify-center">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          <span className="sr-only">Cargando...</span>
        </span>
      )}
    </button>
  );
});

export default Button;
