import { cn } from '@/utils/cn';

export default function BrandMark({
  showText = true,
  compact = false,
  className,
}) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <img
        src="/logo.jpeg"
        alt="PrestaYa"
        draggable={false}
        className={cn(
          'shrink-0 rounded-xl border border-border/80 object-cover',
          'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]',
          compact ? 'size-8' : 'size-9'
        )}
      />

      {showText && (
        <span className="text-[16px] font-semibold leading-none tracking-[-0.02em] text-foreground">
          Presta<span className="text-primary">Ya</span>
        </span>
      )}
    </div>
  );
}
