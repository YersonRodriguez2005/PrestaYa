import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { listarPrestamos } from '@/services/prestamos.service';
import { getApiErrorMessage } from '@/api/axios';
import { cn } from '@/utils/cn';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { SkeletonCard } from '@/components/ui/Skeleton';
import PrestamoCard from '@/components/prestamos/PrestamoCard';
import NuevoPrestamoModal from '@/components/prestamos/NuevoPrestamoModal';
import QuickAbonoModal from '@/components/dashboard/QuickAbonoModal';

const PAGE_LIMIT = 15;

const FILTER_TABS = [
  { id: 'ACTIVO', label: 'Activos' },
  { id: 'VENCIDOS', label: 'Vencidos' },
  { id: 'PAGADO', label: 'Pagados' },
  { id: 'ALL', label: 'Todos' },
];

export default function PrestamosPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const clienteIdParam = searchParams.get('cliente_id');
  const clienteIdFilter =
    clienteIdParam && /^\d+$/.test(clienteIdParam)
      ? Number(clienteIdParam)
      : undefined;

  const [activeTab, setActiveTab] = useState('ACTIVO');
  const [searchInput, setSearchInput] = useState('');
  const debouncedQuery = useDebounce(searchInput, 300);
  const [page, setPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);

  const [prestamos, setPrestamos] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [nuevoOpen, setNuevoOpen] = useState(false);
  const [abonoPrestamo, setAbonoPrestamo] = useState(null);

  const hasDataRef = useRef(false);
  const activeQuery = debouncedQuery.trim();

  // Soporta abrir el modal directo desde el Dashboard (/prestamos?nuevo=1)
  useEffect(() => {
    if (searchParams.get('nuevo') === '1') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setNuevoOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('nuevo');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [activeTab, debouncedQuery, clienteIdFilter]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadPrestamos() {
      if (hasDataRef.current) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage('');

      const estadoParam =
        activeTab === 'VENCIDOS'
          ? 'ACTIVO'
          : activeTab === 'ALL'
            ? 'all'
            : activeTab;

      try {
        const result = await listarPrestamos(
          {
            q: activeQuery || undefined,
            estado: estadoParam,
            solo_vencidos: activeTab === 'VENCIDOS',
            cliente_id: clienteIdFilter,
            page,
            limit: PAGE_LIMIT,
            sortBy: activeTab === 'VENCIDOS' ? 'fecha_fin' : 'fecha_inicio',
            order: activeTab === 'VENCIDOS' ? 'asc' : 'desc',
          },
          { signal: controller.signal }
        );

        if (!active) return;

        if (
          result.prestamos.length === 0 &&
          page > 1 &&
          result.meta.totalPages > 0 &&
          page > result.meta.totalPages
        ) {
          setPage(result.meta.totalPages);
          return;
        }

        hasDataRef.current = true;
        setPrestamos(result.prestamos);
        setMeta(result.meta);
      } catch (error) {
        if (!active || error?.code === 'ERR_CANCELED') return;
        setErrorMessage(
          getApiErrorMessage(error, 'No pudimos cargar los préstamos.')
        );
      } finally {
        if (active) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }

    loadPrestamos();

    return () => {
      active = false;
      controller.abort();
    };
  }, [activeTab, activeQuery, clienteIdFilter, page, refreshTick]);

  const handleClearClienteFilter = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('cliente_id');
    setSearchParams(next, { replace: true });
  };

  const handleCreated = (nuevoPrestamo) => {
    navigate(`/prestamos/${nuevoPrestamo.id}`);
  };

  const hasAnyFilter = Boolean(activeQuery || clienteIdFilter || activeTab !== 'ALL');

  return (
    <div className="animate-slide-up space-y-6">
      {/* Action Header */}
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Cartera
          </p>
          <div className="mt-1 flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Préstamos
            </h1>
            {!isLoading && (
              <span className="inline-flex min-w-6 items-center justify-center rounded-full border border-border/70 bg-surface-elevated px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                {meta.total}
              </span>
            )}
          </div>
        </div>

        <Button
          onClick={() => setNuevoOpen(true)}
          leftIcon={<Plus className="size-4" aria-hidden="true" />}
          className="hidden md:inline-flex"
        >
          Nuevo préstamo
        </Button>
      </header>

      {/* Filtros segmentados + buscador */}
      <div className="space-y-3">
        <div
          role="tablist"
          aria-label="Filtrar préstamos por estado"
          className="grid grid-cols-4 gap-1 rounded-xl border border-border/70 bg-surface/75 p-1"
        >
          {FILTER_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'relative min-h-9 rounded-lg px-2 text-xs font-medium transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                  active
                    ? 'text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="prestamos-filter-pill"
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

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Buscar por nombre o teléfono..."
              aria-label="Buscar préstamos por cliente"
              className="h-10 w-full rounded-xl border border-border/80 bg-surface/65 pl-9 pr-9 text-sm text-foreground placeholder:text-subtle-foreground transition-all duration-150 hover:border-border focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 [&::-webkit-search-cancel-button]:hidden"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-1.5 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-subtle-foreground transition-colors hover:bg-foreground/6 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {clienteIdFilter && (
            <button
              type="button"
              onClick={handleClearClienteFilter}
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
            >
              <span>
                {prestamos[0]?.cliente_nombre
                  ? `Cliente: ${prestamos[0].cliente_nombre}`
                  : `Cliente #${clienteIdFilter}`}
              </span>
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Error recuperable */}
      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setRefreshTick((prev) => prev + 1)}
            className="self-start sm:self-auto"
          >
            Reintentar
          </Button>
        </div>
      )}

      {/* Listado */}
      {isLoading && prestamos.length === 0 ? (
        <div className="space-y-3" aria-busy="true">
          {[1, 2, 3, 4].map((item) => (
            <SkeletonCard key={item} />
          ))}
        </div>
      ) : prestamos.length > 0 ? (
        <div
          className={cn(
            'space-y-3 transition-opacity duration-200',
            isRefreshing && 'opacity-70'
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
      ) : !errorMessage ? (
        <EmptyState
          icon={activeQuery ? Search : Wallet}
          title={
            activeQuery
              ? `Sin resultados para «${activeQuery}»`
              : activeTab === 'VENCIDOS'
                ? 'Sin préstamos vencidos'
                : activeTab === 'PAGADO'
                  ? 'Aún no hay préstamos pagados'
                  : 'No hay préstamos para mostrar'
          }
          description={
            activeQuery
              ? 'Intenta con otro nombre o limpia los filtros.'
              : activeTab === 'VENCIDOS'
                ? 'Todos tus cobros activos están al día con su fecha.'
                : 'Crea un préstamo nuevo indicando solo nombre, monto, interés mensual y meses.'
          }
          action={
            activeQuery || clienteIdFilter ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearchInput('');
                  if (clienteIdFilter) handleClearClienteFilter();
                }}
              >
                Limpiar filtros
              </Button>
            ) : !hasAnyFilter || activeTab === 'ACTIVO' ? (
              <Button
                onClick={() => setNuevoOpen(true)}
                leftIcon={<Plus className="size-4" aria-hidden="true" />}
              >
                Crear préstamo
              </Button>
            ) : null
          }
        />
      ) : null}

      {/* Paginación */}
      {meta.totalPages > 1 && (
        <nav
          aria-label="Paginación de préstamos"
          className="flex items-center justify-between border-t border-border/60 pt-4"
        >
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1 || isRefreshing}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            leftIcon={<ChevronLeft className="size-4" aria-hidden="true" />}
          >
            Anterior
          </Button>
          <span className="text-xs text-muted-foreground tabular-nums">
            Página {meta.page} de {meta.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= meta.totalPages || isRefreshing}
            onClick={() =>
              setPage((prev) => Math.min(meta.totalPages, prev + 1))
            }
            rightIcon={<ChevronRight className="size-4" aria-hidden="true" />}
          >
            Siguiente
          </Button>
        </nav>
      )}

      {/* Botón flotante móvil (Thumb-Zone) */}
      <button
        type="button"
        onClick={() => setNuevoOpen(true)}
        aria-label="Crear nuevo préstamo"
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-20 inline-flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-glow-emerald transition-all duration-150 hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background md:hidden"
      >
        <Plus className="size-6 stroke-[2.25]" aria-hidden="true" />
      </button>

      {/* Modales / Bottom Sheets */}
      <NuevoPrestamoModal
        open={nuevoOpen}
        onClose={() => setNuevoOpen(false)}
        onSuccess={handleCreated}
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
