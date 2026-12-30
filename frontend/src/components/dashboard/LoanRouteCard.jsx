import { motion } from 'framer-motion';
import { Banknote, CheckCircle2 } from 'lucide-react';
import {
  FRECUENCIA_LABELS,
  formatCOP,
  formatDateCompact,
} from '@/utils/formatters';
import Badge from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

export default function LoanRouteCard({ prestamo, index = 0, onAbonar }) {
  const {
    cliente_nombre,
    frecuencia_pago,
    valor_cuota_sugerida,
    saldo_pendiente,
    porcentaje_pagado,
    fecha_fin,
    vencido,
    pago_hoy,
    abonado_hoy,
  } = prestamo;

  const progressRatio = Math.max(
    0,
    Math.min(1, Number(porcentaje_pagado ?? 0) / 100)
  );
  const frecuenciaLabel =
    FRECUENCIA_LABELS[frecuencia_pago] || frecuencia_pago;

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.2,
        delay: Math.min(index * 0.035, 0.24),
        ease: [0.22, 1, 0.36, 1],
      }}
      className={cn(
        'group relative overflow-hidden rounded-2xl border bg-surface/80 p-4 backdrop-blur-md transition-colors duration-200',
        'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]',
        vencido
          ? 'border-destructive/30 hover:border-destructive/50'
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
            : pago_hoy
              ? 'bg-primary'
              : 'bg-warning/75'
        )}
      />

      {/* Nivel 1: Cliente + estado | Saldo pendiente */}
      <div className="flex items-start justify-between gap-3 pl-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-[15px] font-semibold tracking-tight text-foreground">
              {cliente_nombre}
            </h3>

            {vencido ? (
              <Badge variant="danger" dot>
                Vencido
              </Badge>
            ) : pago_hoy ? (
              <Badge variant="primary">
                <CheckCircle2 className="size-3" aria-hidden="true" />
                Hoy {formatCOP(abonado_hoy)}
              </Badge>
            ) : null}
          </div>

          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {valor_cuota_sugerida
              ? `Cuota ${formatCOP(valor_cuota_sugerida)} · ${frecuenciaLabel}`
              : 'Abono libre'}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-subtle-foreground">
            Saldo
          </p>
          <p className="text-base font-semibold leading-snug text-foreground tabular-nums">
            {formatCOP(saldo_pendiente)}
          </p>
        </div>
      </div>

      {/* Nivel 2: Barra de progreso fina animada por GPU (scaleX) */}
      <div
        className="mt-3.5 pl-2"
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
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'h-full w-full origin-left rounded-full',
              vencido ? 'bg-destructive' : 'bg-primary'
            )}
          />
        </div>
      </div>

      {/* Nivel 3: Metadato compacto + Acción rápida de 1 toque */}
      <div className="mt-3 flex items-center justify-between gap-3 pl-2">
        <div className="flex items-center gap-2 text-xs text-subtle-foreground tabular-nums">
          <span>{Math.round(progressRatio * 100)}% pagado</span>
          <span aria-hidden="true">·</span>
          <span className={cn(vencido && 'font-medium text-destructive/90')}>
            {vencido ? `Venció ${formatDateCompact(fecha_fin)}` : `Vence ${formatDateCompact(fecha_fin)}`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onAbonar?.(prestamo)}
          className={cn(
            'inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-all duration-150',
            'active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
            pago_hoy
              ? 'border border-border/80 bg-surface-elevated text-foreground hover:border-primary/40'
              : 'bg-primary text-primary-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] hover:brightness-110'
          )}
        >
          <Banknote className="size-3.5" aria-hidden="true" />
          {pago_hoy ? 'Otro abono' : 'Abonar'}
        </button>
      </div>
    </motion.article>
  );
}
