import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { formatCOP } from '@/utils/formatters';
import { cn } from '@/utils/cn';
import Badge from '@/components/ui/Badge';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'C';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function ClienteRow({ cliente, index = 0 }) {
  const {
    id,
    nombre,
    telefono,
    nota,
    activo = true,
    prestamos_activos = 0,
    saldo_pendiente_total = 0,
  } = cliente;

  const activosCount = Number(prestamos_activos ?? 0);
  const saldoTotal = Number(saldo_pendiente_total ?? 0);
  const hasDebt = activo && saldoTotal > 0;

  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.18,
        delay: Math.min(index * 0.025, 0.2),
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <Link
        to={`/clientes/${id}`}
        className={cn(
          'group flex min-h-17 items-center justify-between gap-3 px-4 py-3 transition-colors duration-150 sm:px-5',
          'hover:bg-foreground/3 focus-visible:relative focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50',
          !activo && 'opacity-75 hover:opacity-100'
        )}
      >
        {/* Bloque izquierdo: Monograma + identidad */}
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <span
            aria-hidden="true"
            className={cn(
              'inline-flex size-10 shrink-0 items-center justify-center rounded-xl border text-xs font-semibold tracking-wide',
              'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]',
              !activo
                ? 'border-border/50 bg-background/60 text-subtle-foreground'
                : hasDebt
                  ? 'border-primary/25 bg-primary/10 text-primary'
                  : 'border-border/80 bg-surface-elevated text-foreground/85'
            )}
          >
            {getInitials(nombre)}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-[15px] font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
                {nombre}
              </p>

              {!activo ? (
                <Badge variant="neutral">Archivado</Badge>
              ) : activosCount > 0 ? (
                <Badge variant="primary" dot>
                  {activosCount} {activosCount === 1 ? 'activo' : 'activos'}
                </Badge>
              ) : null}
            </div>

            <p className="mt-0.5 truncate text-xs text-muted-foreground tabular-nums">
              {telefono || 'Sin teléfono'}
              {nota ? ` · ${nota}` : ''}
            </p>
          </div>
        </div>

        {/* Bloque derecho: Saldo alineado verticalmente + indicador */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="text-right">
            {hasDebt ? (
              <>
                <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground">
                  Saldo
                </p>
                <p className="text-sm font-semibold text-foreground tabular-nums sm:text-[15px]">
                  {formatCOP(saldoTotal)}
                </p>
              </>
            ) : (
              <p className="text-xs font-medium text-subtle-foreground">
                {activo ? 'Al día' : 'Inactivo'}
              </p>
            )}
          </div>

          <ChevronRight
            className="size-4 shrink-0 text-subtle-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
            aria-hidden="true"
          />
        </div>
      </Link>
    </motion.li>
  );
}
