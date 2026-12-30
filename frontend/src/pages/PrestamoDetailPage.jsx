import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Pencil,
  Phone,
  Smartphone,
  Trash2,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { eliminarPrestamo, obtenerPrestamo } from '@/services/prestamos.service';
import { eliminarAbono } from '@/services/abonos.service';
import { getApiErrorMessage } from '@/api/axios';
import {
  FRECUENCIA_LABELS,
  METODO_PAGO_LABELS,
  formatCOP,
  formatDateShort,
} from '@/utils/formatters';
import { FRECUENCIA_SUFIJO } from '@/utils/prestamoCalc';
import { cn } from '@/utils/cn';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';
import { Skeleton, SkeletonRow } from '@/components/ui/Skeleton';
import QuickAbonoModal from '@/components/dashboard/QuickAbonoModal';
import EditarPrestamoModal from '@/components/prestamos/EditarPrestamoModal';
import EditarAbonoModal from '@/components/prestamos/EditarAbonoModal';

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando préstamo">
      <div className="flex items-center justify-between">
        <Skeleton className="h-9 w-28 rounded-xl" />
        <div className="flex gap-2">
          <Skeleton className="size-10 rounded-xl" />
          <Skeleton className="size-10 rounded-xl" />
        </div>
      </div>

      <div className="rounded-2xl border border-border/60 bg-surface/80 p-5 space-y-4">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-2 w-full rounded-full" />
        <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-10 w-full" />
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/60 bg-surface/80">
        {[1, 2, 3].map((item) => (
          <SkeletonRow key={item} />
        ))}
      </div>
    </div>
  );
}

export default function PrestamoDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const prestamoId = /^\d+$/.test(id || '') ? Number(id) : null;

  const [prestamo, setPrestamo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  // Estados de modales
  const [abonoModalOpen, setAbonoModalOpen] = useState(false);
  const [editPrestamoOpen, setEditPrestamoOpen] = useState(false);
  const [deletePrestamoOpen, setDeletePrestamoOpen] = useState(false);
  const [isDeletingPrestamo, setIsDeletingPrestamo] = useState(false);

  const [editingAbono, setEditingAbono] = useState(null);
  const [deletingAbono, setDeletingAbono] = useState(null);
  const [isDeletingAbono, setIsDeletingAbono] = useState(false);

  useEffect(() => {
    if (!prestamoId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNotFound(true);
      setIsLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    let active = true;

    async function loadDetail() {
      if (!prestamo) setIsLoading(true);
      setErrorMessage('');
      setNotFound(false);

      try {
        const result = await obtenerPrestamo(prestamoId, {
          signal: controller.signal,
        });
        if (!active) return;
        setPrestamo(result);
      } catch (error) {
        if (!active || error?.code === 'ERR_CANCELED') return;
        if (error?.response?.status === 404) {
          setNotFound(true);
          return;
        }
        setErrorMessage(
          getApiErrorMessage(error, 'No pudimos cargar el detalle del préstamo.')
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadDetail();

    return () => {
      active = false;
      controller.abort();
    };
  }, [prestamo, prestamoId, refreshTick]);

  const handleDeletePrestamo = async () => {
    if (!prestamo) return;
    setIsDeletingPrestamo(true);

    try {
      const result = await eliminarPrestamo(prestamo.id);
      toast.success(
        result.abonos_eliminados > 0
          ? `Préstamo eliminado (${result.abonos_eliminados} abonos borrados)`
          : 'Préstamo eliminado correctamente'
      );
      navigate('/prestamos', { replace: true });
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, 'No pudimos eliminar el préstamo.')
      );
      setIsDeletingPrestamo(false);
    }
  };

  const handleDeleteAbono = async () => {
    if (!deletingAbono) return;
    setIsDeletingAbono(true);

    try {
      const result = await eliminarAbono(deletingAbono.id);
      toast.success(
        result.reabierto
          ? 'Abono eliminado y préstamo reabierto como ACTIVO'
          : 'Abono eliminado correctamente'
      );
      setDeletingAbono(null);
      setRefreshTick((prev) => prev + 1);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'No pudimos eliminar el abono.'));
    } finally {
      setIsDeletingAbono(false);
    }
  };

  if (isLoading && !prestamo) {
    return <DetailSkeleton />;
  }

  if (notFound) {
    return (
      <div className="animate-slide-up space-y-6">
        <EmptyState
          icon={Wallet}
          title="Préstamo no encontrado"
          description="Es posible que haya sido eliminado o que el enlace no sea válido."
          action={
            <Link
              to="/prestamos"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Volver a préstamos
            </Link>
          }
        />
      </div>
    );
  }

  if (errorMessage && !prestamo) {
    return (
      <div className="animate-slide-up space-y-4">
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setRefreshTick((prev) => prev + 1)}
          >
            Reintentar
          </Button>
        </div>
      </div>
    );
  }

  if (!prestamo) return null;

  const isPagado = prestamo.estado === 'PAGADO';
  const progressRatio = isPagado
    ? 1
    : Math.max(0, Math.min(1, Number(prestamo.porcentaje_pagado ?? 0) / 100));
  const abonos = prestamo.abonos || [];
  const sufijo = FRECUENCIA_SUFIJO[prestamo.frecuencia_pago];
  const cuotaDecimals =
    prestamo.valor_cuota_sugerida !== null &&
    !Number.isInteger(Number(prestamo.valor_cuota_sugerida));
  const telHref = prestamo.cliente_telefono
    ? `tel:${prestamo.cliente_telefono.replace(/[^\d+]/g, '')}`
    : null;

  return (
    <div className="animate-slide-up space-y-6">
      {/* Barra superior contextual */}
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/prestamos"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Préstamos
        </Link>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setEditPrestamoOpen(true)}
            aria-label="Editar préstamo"
            title="Editar préstamo"
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-border/70 bg-surface/75 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <Pencil className="size-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setDeletePrestamoOpen(true)}
            aria-label="Eliminar préstamo"
            title="Eliminar préstamo"
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-border/70 bg-surface/75 text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/50"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Hero de saldo + ficha técnica compacta */}
      <section
        className={cn(
          'relative overflow-hidden rounded-2xl border bg-surface/90 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)]',
          prestamo.vencido ? 'border-destructive/30' : 'border-border/70'
        )}
      >
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute -right-14 -top-14 size-44 rounded-full blur-3xl',
            prestamo.vencido ? 'bg-destructive/15' : 'bg-primary/14'
          )}
        />

        <div className="relative z-10 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground">
                  {prestamo.cliente_nombre}
                </h1>
                {isPagado ? (
                  <Badge variant="primary">
                    <CheckCircle2 className="size-3" aria-hidden="true" />
                    Pagado
                  </Badge>
                ) : prestamo.vencido ? (
                  <Badge variant="danger" dot>
                    Vencido
                  </Badge>
                ) : (
                  <Badge variant="warning" dot>
                    Activo
                  </Badge>
                )}
              </div>

              {telHref && (
                <a
                  href={telHref}
                  className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-primary tabular-nums"
                >
                  <Phone className="size-3.5" aria-hidden="true" />
                  {prestamo.cliente_telefono}
                </a>
              )}
            </div>

            {!isPagado && (
              <Button
                onClick={() => setAbonoModalOpen(true)}
                leftIcon={<Banknote className="size-4" aria-hidden="true" />}
                className="w-full sm:w-auto"
              >
                Registrar abono
              </Button>
            )}
          </div>

          {/* Cifra protagonista */}
          <div className="mt-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {isPagado ? 'Total liquidado' : 'Saldo pendiente'}
            </p>
            <p
              className={cn(
                'mt-1.5 text-3xl font-bold leading-none tracking-[-0.03em] tabular-nums sm:text-4xl',
                isPagado ? 'text-primary' : 'text-foreground'
              )}
            >
              {formatCOP(
                isPagado ? prestamo.total_a_pagar : prestamo.saldo_pendiente
              )}
            </p>
          </div>

          {/* Progreso GPU */}
          <div className="mt-5 space-y-2">
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-background/90"
              role="progressbar"
              aria-valuenow={Math.round(progressRatio * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Porcentaje pagado del préstamo"
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: progressRatio }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  'h-full w-full origin-left rounded-full',
                  prestamo.vencido ? 'bg-destructive' : 'bg-primary'
                )}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
              <span>
                Abonado{' '}
                <strong className="font-medium text-foreground">
                  {formatCOP(prestamo.total_abonado)}
                </strong>
              </span>
              <span>
                Total{' '}
                <strong className="font-medium text-foreground">
                  {formatCOP(prestamo.total_a_pagar)}
                </strong>{' '}
                ({Math.round(progressRatio * 100)}%)
              </span>
            </div>
          </div>

          {prestamo.nota && (
            <p className="mt-4 rounded-xl border border-border/50 bg-background/45 px-3 py-2 text-xs text-muted-foreground">
              {prestamo.nota}
            </p>
          )}
        </div>

        {/* Tira compacta de condiciones (líneas de 1px, cero cajas sueltas) */}
        <dl className="relative z-10 grid grid-cols-2 divide-x divide-y divide-border/60 border-t border-border/60 bg-foreground/1.5 sm:grid-cols-4 sm:divide-y-0">
          <div className="px-4 py-3">
            <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-subtle-foreground">
              Prestado
            </dt>
            <dd className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
              {formatCOP(prestamo.monto_prestado)}
            </dd>
          </div>

          <div className="px-4 py-3">
            <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-subtle-foreground">
              Interés
            </dt>
            <dd className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
              {prestamo.porcentaje_mensual}% · {prestamo.meses_plazo}m
            </dd>
          </div>

          <div className="px-4 py-3">
            <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-subtle-foreground">
              Cuota
            </dt>
            <dd className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
              {prestamo.valor_cuota_sugerida !== null
                ? `${formatCOP(prestamo.valor_cuota_sugerida, { decimals: cuotaDecimals })}/${sufijo}`
                : FRECUENCIA_LABELS.LIBRE}
            </dd>
          </div>

          <div className="px-4 py-3">
            <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-subtle-foreground">
              Vence
            </dt>
            <dd
              className={cn(
                'mt-0.5 text-sm font-semibold tabular-nums',
                prestamo.vencido ? 'text-destructive' : 'text-foreground'
              )}
            >
              {formatDateShort(prestamo.fecha_fin)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Historial de abonos */}
      <section aria-label="Historial de abonos" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Abonos
            </h2>
            <span className="inline-flex min-w-6 items-center justify-center rounded-full border border-border/70 bg-surface-elevated px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
              {abonos.length}
            </span>
          </div>

          <p className="text-xs text-subtle-foreground tabular-nums">
            Inicio {formatDateShort(prestamo.fecha_inicio)}
          </p>
        </div>

        {abonos.length > 0 ? (
          <div className="overflow-hidden rounded-2xl border border-border/60 bg-surface/80 backdrop-blur-md">
            <ul className="divide-y divide-border/50">
              {abonos.map((abono) => {
                const MetodoIcon =
                  abono.metodo_pago === 'TRANSFERENCIA' ? Smartphone : Wallet;

                return (
                  <li
                    key={abono.id}
                    className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-foreground/2"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-surface-elevated text-primary"
                      >
                        <MetodoIcon className="size-4" />
                      </span>

                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground tabular-nums">
                          {formatCOP(abono.monto, {
                            decimals: !Number.isInteger(Number(abono.monto)),
                          })}
                        </p>
                        <p className="truncate text-xs text-muted-foreground tabular-nums">
                          {formatDateShort(abono.fecha_pago)} ·{' '}
                          {METODO_PAGO_LABELS[abono.metodo_pago] ||
                            abono.metodo_pago}
                          {abono.nota ? ` · ${abono.nota}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingAbono(abono)}
                        aria-label={`Editar abono de ${formatCOP(abono.monto)}`}
                        className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-subtle-foreground transition-colors hover:bg-foreground/6 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeletingAbono(abono)}
                        aria-label={`Eliminar abono de ${formatCOP(abono.monto)}`}
                        className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-subtle-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/50"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <EmptyState
            icon={Banknote}
            title="Sin abonos registrados"
            description="Cada pago que recibas quedará guardado aquí y descontará el saldo automáticamente."
            action={
              !isPagado ? (
                <Button
                  size="sm"
                  onClick={() => setAbonoModalOpen(true)}
                  leftIcon={<Banknote className="size-4" aria-hidden="true" />}
                >
                  Registrar primer abono
                </Button>
              ) : null
            }
          />
        )}
      </section>

      {/* Modales y confirmaciones */}
      <QuickAbonoModal
        prestamo={prestamo}
        open={abonoModalOpen}
        onClose={() => setAbonoModalOpen(false)}
        onSuccess={() => setRefreshTick((prev) => prev + 1)}
      />

      <EditarPrestamoModal
        prestamo={prestamo}
        open={editPrestamoOpen}
        onClose={() => setEditPrestamoOpen(false)}
        onSuccess={() => setRefreshTick((prev) => prev + 1)}
      />

      <EditarAbonoModal
        abono={editingAbono}
        prestamo={prestamo}
        open={Boolean(editingAbono)}
        onClose={() => setEditingAbono(null)}
        onSuccess={() => setRefreshTick((prev) => prev + 1)}
      />

      <Modal
        open={deletePrestamoOpen}
        onClose={isDeletingPrestamo ? undefined : () => setDeletePrestamoOpen(false)}
        closeOnBackdrop={!isDeletingPrestamo}
        title="¿Eliminar préstamo?"
        description="Esta acción no se puede deshacer."
        size="sm"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              variant="secondary"
              onClick={() => setDeletePrestamoOpen(false)}
              disabled={isDeletingPrestamo}
              className="sm:flex-1"
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              isLoading={isDeletingPrestamo}
              onClick={handleDeletePrestamo}
              leftIcon={<Trash2 className="size-4" aria-hidden="true" />}
              className="sm:flex-1"
            >
              Eliminar
            </Button>
          </div>
        }
      >
        <p className="text-sm text-muted-foreground">
          Se eliminará el préstamo de{' '}
          <strong className="font-medium text-foreground">
            {prestamo.cliente_nombre}
          </strong>{' '}
          por{' '}
          <strong className="font-medium text-foreground tabular-nums">
            {formatCOP(prestamo.monto_prestado)}
          </strong>
          {abonos.length > 0
            ? ` junto con sus ${abonos.length} abonos registrados.`
            : '.'}
        </p>
      </Modal>

      <Modal
        open={Boolean(deletingAbono)}
        onClose={isDeletingAbono ? undefined : () => setDeletingAbono(null)}
        closeOnBackdrop={!isDeletingAbono}
        title="¿Eliminar abono?"
        description={
          isPagado
            ? 'Al eliminar este abono, el préstamo se reabrirá como ACTIVO.'
            : 'El saldo pendiente se recalculará automáticamente.'
        }
        size="sm"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              variant="secondary"
              onClick={() => setDeletingAbono(null)}
              disabled={isDeletingAbono}
              className="sm:flex-1"
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              isLoading={isDeletingAbono}
              onClick={handleDeleteAbono}
              leftIcon={<Trash2 className="size-4" aria-hidden="true" />}
              className="sm:flex-1"
            >
              Eliminar
            </Button>
          </div>
        }
      >
        {deletingAbono && (
          <p className="text-sm text-muted-foreground tabular-nums">
            Abono del{' '}
            <strong className="font-medium text-foreground">
              {formatDateShort(deletingAbono.fecha_pago)}
            </strong>{' '}
            por{' '}
            <strong className="font-medium text-foreground">
              {formatCOP(deletingAbono.monto)}
            </strong>
            .
          </p>
        )}
      </Modal>
    </div>
  );
}
