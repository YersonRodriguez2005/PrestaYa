import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useDebounce } from '@/hooks/useDebounce';
import { obtenerResumenDashboard } from '@/services/dashboard.service';
import { getApiErrorMessage } from '@/api/axios';
import { getTodayBogota } from '@/utils/formatters';
import { isValidDateString } from '@/utils/schemas/dashboard.schema';
import { cn } from '@/utils/cn';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { SkeletonCard } from '@/components/ui/Skeleton';
import MetricsBento, {
  MetricsBentoSkeleton,
} from '@/components/dashboard/MetricsBento';
import LoanRouteCard from '@/components/dashboard/LoanRouteCard';
import QuickAbonoModal from '@/components/dashboard/QuickAbonoModal';

const PAGE_LIMIT = 10;

const headerDateFormatter = new Intl.DateTimeFormat('es-CO', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
});

function formatHeaderDate(dateStr) {
  if (!isValidDateString(dateStr)) return dateStr || '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return headerDateFormatter.format(date).replace('.', '');
}

export default function DashboardPage() {
  const { user } = useAuth();
  const today = getTodayBogota();

  const [selectedFecha, setSelectedFecha] = useState(today);
  const [searchInput, setSearchInput] = useState('');
  const debouncedQuery = useDebounce(searchInput, 300);
  const [page, setPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);

  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedPrestamo, setSelectedPrestamo] = useState(null);

  const hasDataRef = useRef(false);
  const dateInputRef = useRef(null);

  const firstName = user?.nombre?.trim().split(/\s+/)[0] || 'hola';
  const isToday = selectedFecha === today;
  const activeQuery = debouncedQuery.trim();

  // Reinicia paginación cuando cambia el término buscado
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [debouncedQuery]);

  // Carga reactiva con cancelación AbortController
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function fetchResumen() {
      if (hasDataRef.current) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMessage('');

      try {
        const result = await obtenerResumenDashboard(
          {
            fecha: selectedFecha,
            q: activeQuery || undefined,
            page,
            limit: PAGE_LIMIT,
          },
          { signal: controller.signal }
        );

        if (!active) return;

        // Si se cerró el último préstamo de la última página, retrocede limpiamente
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
        setData(result);
      } catch (error) {
        if (!active || error?.code === 'ERR_CANCELED') return;
        setErrorMessage(
          getApiErrorMessage(
            error,
            'No pudimos cargar el resumen. Intenta nuevamente.'
          )
        );
      } finally {
        if (active) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }

    fetchResumen();

    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedFecha, activeQuery, page, refreshTick]);

  const handleOpenDatePicker = () => {
    const el = dateInputRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // Fallback para navegadores sin showPicker
      }
    }
    el.focus();
    el.click();
  };

  const handleDateChange = (event) => {
    const value = event.target.value;
    if (isValidDateString(value)) {
      setSelectedFecha(value);
      setPage(1);
    }
  };

  const handleRefresh = () => {
    setRefreshTick((prev) => prev + 1);
  };

  const handleAbonoSuccess = () => {
    setRefreshTick((prev) => prev + 1);
  };

  const prestamos = data?.prestamos ?? [];
  const meta = data?.meta ?? { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 0 };

  return (
    <div className="animate-slide-up space-y-6">
      {/* Action Header */}
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            {isToday ? 'Hoy · ' : ''}
            {formatHeaderDate(selectedFecha)}
          </p>
          <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Hola, {firstName}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Selector discreto de fecha */}
          <div className="relative">
            <input
              ref={dateInputRef}
              type="date"
              value={selectedFecha}
              onChange={handleDateChange}
              aria-label="Cambiar fecha de consulta"
              tabIndex={-1}
              className="pointer-events-none absolute inset-0 opacity-0"
            />
            <button
              type="button"
              onClick={handleOpenDatePicker}
              aria-label="Consultar otra fecha"
              title="Consultar otra fecha"
              className={cn(
                'inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                !isToday
                  ? 'border-warning/40 bg-warning/10 text-warning'
                  : 'border-border/70 bg-surface/75 text-muted-foreground hover:border-primary/40 hover:text-foreground'
              )}
            >
              <Calendar className="size-4.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            aria-label="Actualizar resumen"
            title="Actualizar resumen"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border/70 bg-surface/75 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <RefreshCw
              className={cn(
                'size-4.5',
                (isLoading || isRefreshing) && 'animate-spin'
              )}
              aria-hidden="true"
            />
          </button>

          {/* CTA de escritorio (en móvil vive en el FAB inferior) */}
          <Link
            to="/prestamos?nuevo=1"
            className="hidden min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22)] transition-all duration-150 hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background md:inline-flex"
          >
            <Plus className="size-4" aria-hidden="true" />
            Nuevo préstamo
          </Link>
        </div>
      </header>

      {/* Banner de error recuperable */}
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
            onClick={handleRefresh}
            className="self-start sm:self-auto"
          >
            Reintentar
          </Button>
        </div>
      )}

      {/* 4 métricas minimalistas */}
      {isLoading && !data ? (
        <MetricsBentoSkeleton />
      ) : data ? (
        <MetricsBento
          resumen={data.resumen}
          fecha={data.fecha}
          isToday={isToday}
          onResetToday={() => {
            setSelectedFecha(today);
            setPage(1);
          }}
          isRefreshing={isRefreshing}
        />
      ) : null}

      {/* Lista priorizada de préstamos activos */}
      <section aria-label="Cobros activos" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Cobros activos
            </h2>
            {data && (
              <span className="inline-flex min-w-6 items-center justify-center rounded-full border border-border/70 bg-surface-elevated px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                {meta.total}
              </span>
            )}
          </div>

          {/* Buscador rápido minimalista */}
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Buscar cliente..."
              aria-label="Buscar cliente por nombre o teléfono"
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
        </div>

        {/* Estado de carga / lista / vacíos */}
        {isLoading && !data ? (
          <div className="space-y-3" aria-busy="true">
            {[1, 2, 3].map((item) => (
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
              <LoanRouteCard
                key={prestamo.id}
                prestamo={prestamo}
                index={index}
                onAbonar={setSelectedPrestamo}
              />
            ))}
          </div>
        ) : activeQuery ? (
          <EmptyState
            icon={Search}
            title={`Sin resultados para «${activeQuery}»`}
            description="No encontramos préstamos activos que coincidan con ese nombre o teléfono."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSearchInput('')}
              >
                Limpiar búsqueda
              </Button>
            }
          />
        ) : !errorMessage ? (
          <EmptyState
            icon={Wallet}
            title="Sin préstamos activos"
            description="Cuando crees tu primer préstamo, aparecerá aquí listo para registrar abonos en un toque."
            action={
              <Link
                to="/prestamos?nuevo=1"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.22)] transition-all hover:brightness-110 active:scale-[0.98]"
              >
                <Plus className="size-4" aria-hidden="true" />
                Crear préstamo
              </Link>
            }
          />
        ) : null}

        {/* Paginación mínima solo cuando hay más de una página */}
        {meta.totalPages > 1 && (
          <nav
            aria-label="Paginación de préstamos activos"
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
      </section>

      {/* Botón flotante móvil (Thumb-Zone, sobre la barra inferior) */}
      <Link
        to="/prestamos?nuevo=1"
        aria-label="Crear nuevo préstamo"
        className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-20 inline-flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-glow-emerald transition-all duration-150 hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background md:hidden"
      >
        <Plus className="size-6 stroke-[2.25]" aria-hidden="true" />
      </Link>

      {/* Bottom Sheet / Modal de abono rápido */}
      <QuickAbonoModal
        prestamo={selectedPrestamo}
        defaultFecha={selectedFecha}
        open={Boolean(selectedPrestamo)}
        onClose={() => setSelectedPrestamo(null)}
        onSuccess={handleAbonoSuccess}
      />
    </div>
  );
}
