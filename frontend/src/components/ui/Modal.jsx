import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/utils/cn';

const SIZE_CLASSES = {
  sm: 'md:max-w-sm',
  md: 'md:max-w-md',
  lg: 'md:max-w-lg',
};

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer = null,
  size = 'md',
  closeOnBackdrop = true,
  className,
}) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          aria-describedby={description ? descriptionId : undefined}
        >
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={closeOnBackdrop ? onClose : undefined}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Panel híbrido: Bottom Sheet móvil / Diálogo escritorio */}
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden',
              'rounded-t-3xl border border-border/80 bg-surface-elevated shadow-2xl shadow-black/50',
              'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] md:rounded-2xl',
              SIZE_CLASSES[size] || SIZE_CLASSES.md,
              className
            )}
          >
            {/* Manija táctil solo visible en móvil */}
            <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
              <div className="h-1 w-10 rounded-full bg-border" />
            </div>

            {(title || onClose) && (
              <div className="flex items-start justify-between gap-4 border-b border-border/60 px-5 pb-4 pt-3.5 md:pt-5">
                <div className="min-w-0">
                  {title && (
                    <h2
                      id={titleId}
                      className="text-lg font-semibold tracking-tight text-foreground"
                    >
                      {title}
                    </h2>
                  )}
                  {description && (
                    <p
                      id={descriptionId}
                      className="mt-1 text-sm leading-relaxed text-muted-foreground"
                    >
                      {description}
                    </p>
                  )}
                </div>

                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Cerrar ventana"
                    className="-mr-2 -mt-1 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-foreground/6 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  >
                    <X className="size-5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            <div className="overflow-y-auto px-5 py-4">{children}</div>

            {footer && (
              <div className="border-t border-border/60 bg-surface/60 px-5 pb-safe pt-3.5 md:pb-4">
                {footer}
              </div>
            )}
            {!footer && <div className="pb-safe md:hidden" aria-hidden="true" />}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
