import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { obtenerCliente } from '@/services/clientes.service';
import { listarPrestamos } from '@/services/prestamos.service';
import { getApiErrorMessage } from '@/api/axios';
import { formatCOP, formatDateShort } from '@/utils/formatters';
import { cn } from '@/utils/cn';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton';
import PrestamoCard from '@/components/prestamos/PrestamoCard';
import NuevoPrestamoModal from '@/components/prestamos/NuevoPrestamoModal';
import QuickAbonoModal from '@/components/dashboard/QuickAbonoModal';
import ClienteFormModal from '@/components/clientes/ClienteFormModal';
import ClienteActionsModal from '@/components/clientes/ClienteActionsModal';

const LOANS_PAGE_LIMIT = 10;

const LOAN_TABS = [
  { id: 'ACTIVO', label: 'Activos' },
  { id: 'PAGADO', label: 'Pagados' },
  { id: 'all', label: 'Todos' },
];

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'C';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getTelHref(telefono = '') {
  const cleaned = telefono.replace(/[^\d+]/g, '');
  return cleaned.length >= 7 ? `tel:${cleaned}` : null;
}

function getWhatsAppHref(telefono = '') {
  const digits = telefono.replace(/\D/g, '');
  if (digits.length < 7) return null;
  const normalized =
    digits.length === 10 && digits.startsWith('3') ? `57${digits}` : digits;
  return `https://wa.me/${normalized}`;
}

function formatCreatedDate(raw) {
  if (!raw || typeof raw !== 'string') return '—';
  return formatDateShort(raw.slice(0, 10));
}

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando cliente">
      <div className="flex items-center justify-between">
        <Skeleton className="h-9 w-28 rounded-xl" />
        <div className="flex gap-2">
          <Skeleton className="size-10 rounded-xl" />
          <Skeleton className="size-10 rounded-xl" />
          <Skeleton className="size-10 rounded-xl" />
        </div>
      </div>

      <div className="rounded-2xl border border-border/60 bg-surface/80 p-5 space-y-5">
        <div className="flex items-center gap-3.5">
          <Skeleton className="size-12 rounded-2xl" />
          <div className="space-y-2">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 border-t border-border/60 pt-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>

      <div className="space-y-3">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}

export default function ClienteDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const clienteId = /^\d+$/.test(id || '') ? Number(id) : null;

  const [cliente, setCliente] = useState(null);
  const [isLoadingCliente, setIsLoadingCliente] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [notFound, setNotFound] = useState(false);

  const [loanTab, setLoanTab] = useState('ACTIVO');
  const [loansPage, setLoansPage] = useState(1);
  const [prestamos, setPrestamos] = useState([]);
  const [loansMeta, setLoansMeta] = useState({
    page: 1,
    limit: LOANS_PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [isLoadingLoans, setIsLoadingLoans] = useState(true);
  const [isRefreshingLoans, setIsRefreshingLoans] = useState(false);

  const [refreshTick, setRefreshTick] = useState(0);

  // Modales
  const [editOpen, setEditOpen] = useState(false);
  const [actionMode, setActionMode] = useState(null);
  const [nuevoPrestamoOpen, setNuevoPrestamoOpen] = useState(false);
  const [abonoPrestamo, setAbonoPrestamo] = useState(null);

  const hasClienteRef = useRef(false);
  const hasLoansRef = useRef(false);

  // Reinicia estado al navegar entre distintos clientes
  useEffect(() => {
    hasClienteRef.current = false;
    hasLoansRef.current = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCliente(null);
    setPrestamos([]);
    setLoanTab('ACTIVO');
    setLoansPage(1);
  }, [clienteId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoansPage(1);
  }, [loanTab]);

  // Carga del perfil de cliente
  useEffect(() => {
    if (!clienteId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNotFound(true);
      setIsLoadingCliente(false);
      return undefined;
    }

    const controller = new AbortController();
    let active = true;

    async function loadCliente() {
      if (!hasClienteRef.current) setIsLoadingCliente(true);
      setErrorMessage('');
      setNotFound(false);

      try {
        const result = await obtenerCliente(clienteId, {
          signal: controller.signal,
        });
        if (!active) return;
        hasClienteRef.current = true;
        setCliente(result);
      } catch (error) {
        if (!active || error?.code === 'ERR_CANCELED') return;
        if (error?.response?.status === 404) {
          setNotFound(true);
          return;
        }
        setErrorMessage(
          getApiErrorMessage(error, 'No pudimos cargar la información del cliente.')
        );
      } finally {
        if (active) setIsLoadingCliente(false);
      }
    }

    loadCliente();

    return () => {
      active = false;
      controller.abort();
    };
  }, [clienteId, refreshTick]);

  // Carga de los préstamos del cliente
  useEffect(() => {
    if (!clienteId || notFound) return undefined;

    const controller = new AbortController();
    let active = true;

    async function loadPrestamos() {
      if (hasLoansRef.current) {
        setIsRefreshingLoans(true);
      } else {
        setIsLoadingLoans(true);
      }

      try {
        const result = await listarPrestamos(
          {
            cliente_id: clienteId,
            estado: loanTab,
            page: loansPage,
            limit: LOANS_PAGE_LIMIT,
            sortBy: 'fecha_inicio',
            order: 'desc',
          },
          { signal: controller.signal }
        );
        if (!active) return;

        if (
          result.prestamos.length === 0 &&
          loansPage > 1 &&
          result.meta.totalPages > 0 &&
          loansPage > result.meta.totalPages
        ) {
          setLoansPage(result.meta.totalPages);
          return;
        }

        hasLoansRef.current = true;
        setPrestamos(result.prestamos);
        setLoansMeta(result.meta);
      } catch (error) {
        if (!active || error?.code === 'ERR_CANCELED') return;
        setPrestamos([]);
      } finally {
        if (active) {
          setIsLoadingLoans(false);
          setIsRefreshingLoans(false);
        }
      }
    }

    loadPrestamos();

    return () => {
      active = false;
      controller.abort();
    };
  }, [clienteId, loanTab, loansPage, refreshTick, notFound]);

  const handleActionSuccess = ({ action }) => {
    if (action === 'delete') {
      navigate('/clientes', { replace: true });
      return;
    }
    setRefreshTick((prev) => prev + 1);
  };

  if (isLoadingCliente && !cliente) {
    return <DetailSkeleton />;
  }

  if (notFound) {
    return (
      <div className="animate-slide-up space-y-6">
        <EmptyState
          icon={Users}
          title="Cliente no encontrado"
          description="Es posible que haya sido eliminado o que el enlace no sea válido."
          action={
            <Link
              to="/clientes"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Volver a clientes
            </Link>
          }
        />
      </div>
    );
  }

  if (errorMessage && !cliente) {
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

  if (!cliente) return null;

  const isActivo = cliente.activo !== false;
  const activosCount = Number(cliente.prestamos_activos ?? 0);
  const saldoTotal = Number(cliente.saldo_pendiente_total ?? 0);
  const telHref = getTelHref(cliente.telefono || '');
  const whatsAppHref = getWhatsAppHref(cliente.telefono || '');

  return (
    <div className="animate-slide-up space-y-6">
      {/* Barra superior contextual */}
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/clientes"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Clientes
        </Link>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            aria-label="Editar cliente"
            title="Editar cliente"
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-border/70 bg-surface/75 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <Pencil className="size-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setActionMode(isActivo ? 'archive' : 'reactivate')}
            aria-label={isActivo ? 'Archivar cliente' : 'Reactivar cliente'}
            title={isActivo ? 'Archivar cliente' : 'Reactivar cliente'}
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-border/70 bg-surface/75 text-muted-foreground transition-colors hover:border-warning/40 hover:text-warning focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning/50"
          >
            {isActivo ? (
              <Archive className="size-4" aria-hidden="true" />
            ) : (
              <RotateCcw className="size-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActionMode('delete')}
            aria-label="Eliminar cliente"
            title="Eliminar cliente"
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-border/70 bg-surface/75 text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/50"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Tarjeta hero del cliente */}
      <section className="relative overflow-hidden rounded-2xl border border-border/70 bg-surface/90 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.07)]">
        {isActivo && saldoTotal > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-14 size-44 rounded-full bg-primary/14 blur-3xl"
          />
        )}

        <div className="relative z-10 space-y-5 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <span
                aria-hidden="true"
                className={cn(
                  'inline-flex size-12 shrink-0 items-center justify-center rounded-2xl border text-sm font-semibold tracking-wide',
                  'shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]',
                  !isActivo
                    ? 'border-border/60 bg-background/60 text-subtle-foreground'
                    : saldoTotal > 0
                      ? 'border-primary/30 bg-primary/12 text-primary'
                      : 'border-border/80 bg-surface-elevated text-foreground'
                )}
              >
                {getInitials(cliente.nombre)}
              </span>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground">
                    {cliente.nombre}
                  </h1>

                  {!isActivo ? (
                    <Badge variant="neutral">Archivado</Badge>
                  ) : saldoTotal > 0 ? (
                    <Badge variant="primary" dot>
                      Con saldo
                    </Badge>
                  ) : (
                    <Badge variant="neutral">Al día</Badge>
                  )}
                </div>

                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                  {cliente.telefono || 'Sin teléfono registrado'}
                </p>
              </div>
            </div>

            {isActivo ? (
              <Button
                onClick={() => setNuevoPrestamoOpen(true)}
                leftIcon={<Plus className="size-4" aria-hidden="true" />}
                className="w-full sm:w-auto"
              >
                Nuevo préstamo
              </Button>
            ) : (
              <Button
                variant="secondary"
                onClick={() => setActionMode('reactivate')}
                leftIcon={<RotateCcw className="size-4" aria-hidden="true" />}
                className="w-full sm:w-auto"
              >
                Reactivar cliente
              </Button>
            )}
          </div>

          {/* Acciones directas de contacto */}
          {(telHref || whatsAppHref) && (
            <div className="flex flex-wrap gap-2">
              {telHref && (
                <a
                  href={telHref}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border/80 bg-surface-elevated px-3.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                >
                  <Phone className="size-3.5" aria-hidden="true" />
                  Llamar
                </a>
              )}

              {whatsAppHref && (
                <a
                  href={whatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-primary/25 bg-primary/10 px-3.5 text-xs font-medium text-primary transition-colors hover:bg-primary/18 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                >
                  <MessageCircle className="size-3.5" aria-hidden="true" />
                  WhatsApp
                </a>
              )}
            </div>
          )}

          {cliente.nota && (
            <p className="rounded-xl border border-border/50 bg-background/45 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
              {cliente.nota}
            </p>
          )}

          {!isActivo && (
            <p className="rounded-xl border border-warning/25 bg-warning/10 px-3.5 py-2.5 text-xs leading-relaxed text-warning">
              Este cliente está archivado. Reactívalo para volver a crearle
              préstamos.
            </p>
          )}
        </div>

        {/* Resumen compacto dividido por líneas de 1px */}
        <dl className="relative z-10 grid grid-cols-3 divide-x divide-border/60 border-t border-border/60 bg-foreground/1.5">
          <div className="px-4 py-3 sm:px-5">
            <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-subtle-foreground">
              Saldo
            </dt>
            <dd
              className={cn(
                'mt-0.5 truncate text-sm font-semibold tabular-nums sm:text-base',
                saldoTotal > 0 ? 'text-foreground' : 'text-muted-foreground'
              )}
            >
              {formatCOP(saldoTotal)}
            </dd>
          </div>

          <div className="px-4 py-3 sm:px-5">
            <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-subtle-foreground">
              Activos
            </dt>
            <dd className="mt-0.5 text-sm font-semibold text-foreground tabular-nums sm:text-base">
              {activosCount}
            </dd>
          </div>

          <div className="px-4 py-3 sm:px-5">
            <dt className="text-[11px] font-medium uppercase tracking-[0.06em] text-subtle-foreground">
              Desde
            </dt>
            <dd className="mt-0.5 truncate text-sm font-semibold text-foreground tabular-nums sm:text-base">
              {formatCreatedDate(cliente.created_at)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Préstamos asociados al cliente */}
      <section aria-label="Préstamos del cliente" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Préstamos
            </h2>
            {!isLoadingLoans && (
              <span className="inline-flex min-w-6 items-center justify-center rounded-full border border-border/70 bg-surface-elevated px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                {loansMeta.total}
              </span>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filtrar préstamos del cliente"
            className="grid grid-cols-3 gap-1 rounded-xl border border-border/70 bg-surface/75 p-1 sm:min-w-60"
          >
            {LOAN_TABS.map((tab) => {
              const active = loanTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setLoanTab(tab.id)}
                  className={cn(
                    'relative min-h-9 rounded-lg px-2.5 text-xs font-medium transition-colors',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                    active
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="cliente-loans-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute inset-0 rounded-lg border border-border/90 bg-surface-elevated shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {isLoadingLoans && prestamos.length === 0 ? (
          <div className="space-y-3" aria-busy="true">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : prestamos.length > 0 ? (
          <div
            className={cn(
              'space-y-3 transition-opacity duration-200',
              isRefreshingLoans && 'opacity-70'
            )}
          >
            {prestamos.map((prestamo, index) => (
              <PrestamoCard
                key={prestamo.id}
                prestamo={prestamo}
                index={index}
                onAbonar={setAbonoPrestamo}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Wallet}
            title={
              loanTab === 'ACTIVO'
                ? 'Sin préstamos activos'
                : loanTab === 'PAGADO'
                  ? 'Sin préstamos pagados'
                  : 'Aún sin préstamos registrados'
            }
            description={
              loanTab === 'ACTIVO' && isActivo
                ? 'Puedes crear un préstamo nuevo para este cliente en un toque.'
                : 'No hay registros que coincidan con el filtro seleccionado.'
            }
            action={
              loanTab === 'ACTIVO' && isActivo ? (
                <Button
                  size="sm"
                  onClick={() => setNuevoPrestamoOpen(true)}
                  leftIcon={<Plus className="size-4" aria-hidden="true" />}
                >
                  Crear préstamo
                </Button>
              ) : loanTab !== 'all' ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setLoanTab('all')}
                >
                  Ver todos
                </Button>
              ) : null
            }
          />
        )}

        {loansMeta.totalPages > 1 && (
          <nav
            aria-label="Paginación de préstamos del cliente"
            className="flex items-center justify-between border-t border-border/60 pt-4"
          >
            <Button
              variant="outline"
              size="sm"
              disabled={loansPage <= 1 || isRefreshingLoans}
              onClick={() => setLoansPage((prev) => Math.max(1, prev - 1))}
              leftIcon={<ChevronLeft className="size-4" aria-hidden="true" />}
            >
              Anterior
            </Button>
            <span className="text-xs text-muted-foreground tabular-nums">
              Página {loansMeta.page} de {loansMeta.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={loansPage >= loansMeta.totalPages || isRefreshingLoans}
              onClick={() =>
                setLoansPage((prev) => Math.min(loansMeta.totalPages, prev + 1))
              }
              rightIcon={<ChevronRight className="size-4" aria-hidden="true" />}
            >
              Siguiente
            </Button>
          </nav>
        )}
      </section>

      {/* Modales / Bottom Sheets */}
      <ClienteFormModal
        open={editOpen}
        cliente={cliente}
        onClose={() => setEditOpen(false)}
        onSuccess={(updated) => setCliente((prev) => ({ ...prev, ...updated }))}
      />

      <ClienteActionsModal
        cliente={cliente}
        mode={actionMode}
        onClose={() => setActionMode(null)}
        onSwitchMode={setActionMode}
        onSuccess={handleActionSuccess}
      />

      <NuevoPrestamoModal
        open={nuevoPrestamoOpen}
        defaultCliente={cliente}
        onClose={() => setNuevoPrestamoOpen(false)}
        onSuccess={(nuevoPrestamo) => navigate(`/prestamos/${nuevoPrestamo.id}`)}
      />

      <QuickAbonoModal
        prestamo={abonoPrestamo}
        open={Boolean(abonoPrestamo)}
        onClose={() => setAbonoPrestamo(null)}
        onSuccess={() => setRefreshTick((prev) => prev + 1)}
      />
    </div>
  );
}
