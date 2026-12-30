import { RotateCcw, TrendingUp, Wallet } from 'lucide-react';
import { formatCOP, formatDateShort } from '@/utils/formatters';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/utils/cn';

export function MetricsBentoSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:gap-4" aria-hidden="true">
      <div className="rounded-2xl border border-border/60 bg-surface/80 p-5 md:col-span-7 md:p-6">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="mt-4 h-10 w-44" />
        <Skeleton className="mt-5 h-3 w-48" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/60 bg-surface/80 md:col-span-5">
        <div className="grid grid-cols-2 divide-x divide-border/60 md:grid-cols-1 md:divide-x-0 md:divide-y">
          <div className="p-4">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-2.5 h-6 w-28" />
          </div>
          <div className="p-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-2.5 h-6 w-28" />
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-border/60 px-4 py-3">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-5 w-8 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export default function MetricsBento({
  resumen,
  fecha,
  isToday,
  onResetToday,
  isRefreshing = false,
}) {
  const recaudado = Number(resumen?.recaudado_hoy ?? 0);
  const capitalPrestado = Number(resumen?.capital_prestado ?? 0);
  const saldoPorCobrar = Number(resumen?.saldo_por_cobrar ?? 0);
  const prestamosActivos = Number(resumen?.prestamos_activos ?? 0);

  return (
    <section
      aria-label="Resumen principal"
      className={cn(
        'grid grid-cols-1 gap-3 transition-opacity duration-200 md:grid-cols-12 md:gap-4',
        isRefreshing && 'opacity-75'
      )}
    >
      {/* Bloque protagonista: Recaudado del día */}
      <article className="relative overflow-hidden rounded-2xl border border-primary/25 bg-surface/90 p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)] md:col-span-7 md:flex md:flex-col md:justify-between md:p-6">
        {/* Luz ambiental esmeralda ultra sutil en esquina superior derecha */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-14 size-44 rounded-full bg-primary/14 blur-3xl"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={cn(
                'size-2 rounded-full',
                recaudado > 0
                  ? 'bg-primary shadow-[0_0_10px_rgba(16,185,129,0.75)]'
                  : 'bg-subtle-foreground/60'
              )}
            />
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {isToday ? 'Recaudado hoy' : `Recaudado · ${formatDateShort(fecha)}`}
            </p>
          </div>

          {!isToday ? (
            <button
              type="button"
              onClick={onResetToday}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-2.5 text-[11px] font-medium text-warning transition-colors hover:bg-warning/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning/50"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Volver a hoy
            </button>
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex size-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary"
            >
              <TrendingUp className="size-4" />
            </span>
          )}
        </div>

        <div className="relative z-10 mt-4 md:mt-5">
          <p className="text-[34px] font-bold leading-none tracking-[-0.03em] text-foreground tabular-nums sm:text-4xl">
            {formatCOP(recaudado)}
          </p>
        </div>

        <p className="relative z-10 mt-4 text-xs text-subtle-foreground">
          {recaudado > 0
            ? 'Suma total de abonos registrados en esta fecha.'
            : isToday
              ? 'Aún no registras abonos hoy. Toca un préstamo para cobrar.'
              : 'No se registraron abonos en la fecha seleccionada.'}
        </p>
      </article>

      {/* Panel unificado de 3 métricas secundarias (sin cajas repetitivas) */}
      <article className="overflow-hidden rounded-2xl border border-border/60 bg-surface/80 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] md:col-span-5 md:flex md:flex-col md:justify-between">
        <div className="grid grid-cols-2 divide-x divide-border/60 md:flex-1 md:grid-cols-1 md:divide-x-0 md:divide-y">
          {/* Capital prestado */}
          <div className="flex flex-col justify-center p-4 md:px-5 md:py-3.5">
            <div className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-info" aria-hidden="true" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                Capital prestado
              </p>
            </div>
            <p className="mt-1.5 text-lg font-semibold tracking-tight text-foreground tabular-nums sm:text-xl">
              {formatCOP(capitalPrestado)}
            </p>
          </div>

          {/* Saldo por cobrar */}
          <div className="flex flex-col justify-center p-4 md:px-5 md:py-3.5">
            <div className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                Por cobrar
              </p>
            </div>
            <p className="mt-1.5 text-lg font-semibold tracking-tight text-foreground tabular-nums sm:text-xl">
              {formatCOP(saldoPorCobrar)}
            </p>
          </div>
        </div>

        {/* Préstamos activos */}
        <div className="flex items-center justify-between border-t border-border/60 bg-foreground/1.5 px-4 py-3 md:px-5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Wallet className="size-3.5 text-subtle-foreground" aria-hidden="true" />
            <span>Préstamos activos</span>
          </div>

          <span className="inline-flex min-w-7 items-center justify-center rounded-full border border-border/80 bg-surface-elevated px-2.5 py-0.5 text-xs font-semibold text-foreground tabular-nums">
            {prestamosActivos}
          </span>
        </div>
      </article>
    </section>
  );
}
