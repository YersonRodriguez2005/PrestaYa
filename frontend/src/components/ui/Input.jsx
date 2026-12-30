import { forwardRef, useId } from 'react';
import { cn } from '@/utils/cn';

const Input = forwardRef(function Input(
  {
    id,
    label,
    hint,
    error,
    leftIcon = null,
    rightElement = null,
    containerClassName,
    className,
    type = 'text',
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div className={cn('space-y-1.5', containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-medium tracking-wide text-muted-foreground"
        >
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        {leftIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 inline-flex items-center text-subtle-foreground"
          >
            {leftIcon}
          </span>
        )}

        <input
          ref={ref}
          id={inputId}
          type={type}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-11 w-full rounded-xl border bg-surface/65 px-3.5 text-sm text-foreground',
            'placeholder:text-subtle-foreground transition-all duration-150',
            'border-border/90 hover:border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20',
            'disabled:cursor-not-allowed disabled:opacity-55',
            leftIcon && 'pl-10',
            rightElement && 'pr-12',
            error &&
              'border-destructive/70 focus:border-destructive focus:ring-destructive/20',
            className
          )}
          {...props}
        />

        {rightElement && (
          <div className="absolute right-1.5 inline-flex items-center">
            {rightElement}
          </div>
        )}
      </div>

      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-subtle-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
});

export default Input;
