import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Banknote, CheckCircle2, ChevronRight } from 'lucide-react';
import {
  FRECUENCIA_LABELS,
  formatCOP,
  formatDateCompact,
} from '@/utils/formatters';
import { cn } from '@/utils/cn';
import Badge from '@/components/ui/Badge';

export default function PrestamoCard({ prestamo, index = 0, onAbonar }) {
  const {
    id,
    cliente_nombre,
    monto_prestado,
    porcentaje_mensual,
    meses_plazo,
    total_a_pagar,
    frecuencia_pago,
    valor_cuota_sugerida,
    saldo_pendiente,
    porcentaje_pagado,
    fecha_fin,
    estado,
    vencido,
  } = prestamo;

  const isPagado = estado === 'PAGADO';
  const progressRatio = isPagado
    ? 1
    : Math.max(0, Math.min(1, Number(porcentaje_pagado ?? 0) / 100));
  const cuotaDecimals =
    valor_cuota_sugerida !== null && !Number.isInteger(Number(valor_cuota_sugerida));

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.2,
        delay: Math.min(index * 0.03, 0.21),
        ease: [0.22, 1, 0.36, 1],
      }}
      className={cn(
        'group relative overflow-hidden rounded-2xl border bg-surface/80 p-4 backdrop-blur-md transition-colors duration-200',
        'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]',
        vencido
          ? 'border-destructive/30 hover:border-destructive/50'
          : isPagado
            ? 'border-border/50 hover:border-primary/30'
            : 'border-border/60 hover:border-primary/35'
      )}
    >
      {/* Indicador lateral mínimo de estado */}
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-y-3 left-0 w-0.75 rounded-r-full',
          vencido
            ? 'bg-destructive'
            : isPagado
              ? 'bg-primary'
              : 'bg-warning/75'
        )}
      />

      {/* Área principal enlazada al detalle */}
      <Link
        to={`/prestamos/${id}`}
        className="block rounded-xl pl-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        {/* Nivel 1: Cliente + Estado | Saldo */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-[15px] font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
                {cliente_nombre}
              </h3>

              {isPagado ? (
                <Badge variant="primary">
                  <CheckCircle2 className="size-3" aria-hidden="true" />
                  Pagado
                </Badge>
              ) : vencido ? (
                <Badge variant="danger" dot>
                  Vencido
                </Badge>
              ) : (
                <Badge variant="neutral">
                  {FRECUENCIA_LABELS[frecuencia_pago] || frecuencia_pago}
                </Badge>
              )}
            </div>

            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              {formatCOP(monto_prestado)} · {porcentaje_mensual}%/mes · {meses_plazo}{' '}
              {meses_plazo === 1 ? 'mes' : 'meses'}
            </p>
          </div>

          <div className="shrink-0 text-right">
            <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-subtle-foreground">
              {isPagado ? 'Total' : 'Saldo'}
            </p>
            <p
              className={cn(
                'text-base font-semibold leading-snug tabular-nums',
                isPagado ? 'text-primary' : 'text-foreground'
              )}
            >
              {formatCOP(isPagado ? total_a_pagar : saldo_pendiente)}
            </p>
          </div>
        </div>

        {/* Nivel 2: Barra de progreso fina GPU (scaleX) */}
        <div
          className="mt-3.5"
          role="progressbar"
          aria-valuenow={Math.round(progressRatio * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Avance de pago de ${cliente_nombre}`}
        >
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-background/90">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: progressRatio }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                'h-full w-full origin-left rounded-full',
                vencido ? 'bg-destructive' : 'bg-primary'
              )}
            />
          </div>
        </div>
      </Link>

      {/* Nivel 3: Metadato + Acción directa */}
      <div className="mt-3 flex items-center justify-between gap-3 pl-2">
        <p className="text-xs text-subtle-foreground tabular-nums">
          {isPagado ? (
            `Cerrado · Venció ${formatDateCompact(fecha_fin)}`
          ) : (
            <>
              <span>
                {valor_cuota_sugerida
                  ? `Cuota ${formatCOP(valor_cuota_sugerida, { decimals: cuotaDecimals })}`
                  : 'Abono libre'}
              </span>
              <span aria-hidden="true"> · </span>
              <span className={cn(vencido && 'font-medium text-destructive/90')}>
                {vencido
                  ? `Venció ${formatDateCompact(fecha_fin)}`
                  : `Vence ${formatDateCompact(fecha_fin)}`}
              </span>
            </>
          )}
        </p>

        <div className="flex shrink-0 items-center gap-1.5">
          {!isPagado && (
            <button
              type="button"
              onClick={() => onAbonar?.(prestamo)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] transition-all duration-150 hover:brightness-110 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              <Banknote className="size-3.5" aria-hidden="true" />
              Abonar
            </button>
          )}

          <Link
            to={`/prestamos/${id}`}
            aria-label={`Ver detalle del préstamo de ${cliente_nombre}`}
            className="inline-flex size-9 items-center justify-center rounded-xl text-subtle-foreground transition-colors hover:bg-foreground/6 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <ChevronRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
