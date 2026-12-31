import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  METODO_PAGO_LABELS,
  formatCOP,
  formatDateShort,
  getTodayBogota,
} from '@/utils/formatters';
import { toCents } from '@/utils/prestamoCalc';
import { cn } from '@/utils/cn';
import Button from '@/components/ui/Button';

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

const monthYearFormatter = new Intl.DateTimeFormat('es-CO', {
  month: 'long',
  year: 'numeric',
});

const monthNameFormatter = new Intl.DateTimeFormat('es-CO', {
  month: 'long',
});

function pad2(value) {
  return String(value).padStart(2, '0');
}

function toDateKey(year, monthIndex, day) {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

function parseYearMonth(dateStr) {
  if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [year, month] = dateStr.split('-').map(Number);
    return { year, month: month - 1 };
  }
  const [year, month] = getTodayBogota().split('-').map(Number);
  return { year, month: month - 1 };
}

function capitalize(text) {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default function AbonosCalendar({
  abonos = [],
  fechaInicio,
  fechaFin,
  isPagado = false,
  onAddAbono,
  onEditAbono,
  onDeleteAbono,
}) {
  const today = getTodayBogota();
  const todayYM = parseYearMonth(today);

  // Si el préstamo ya se liquidó, arranca en el mes del último pago; si sigue activo, en el mes actual
  const [viewMonth, setViewMonth] = useState(() => {
    if (isPagado && abonos.length > 0) {
      const latest = abonos.reduce(
        (max, item) => (item.fecha_pago > max ? item.fecha_pago : max),
        abonos[0].fecha_pago
      );
      return parseYearMonth(latest);
    }
    return todayYM;
  });

  const [direction, setDirection] = useState(1);
  const [selectedDate, setSelectedDate] = useState(null);

  // Agrupar abonos por fecha YYYY-MM-DD usando centavos enteros
  const abonosByDate = useMemo(() => {
    const map = new Map();

    for (const abono of abonos) {
      const key = abono.fecha_pago;
      const existing = map.get(key);
      const cents = toCents(abono.monto);

      if (existing) {
        existing.items.push(abono);
        existing.totalCents += cents;
        existing.total = existing.totalCents / 100;
      } else {
        map.set(key, {
          items: [abono],
          totalCents: cents,
          total: cents / 100,
        });
      }
    }

    return map;
  }, [abonos]);

  const monthKey = `${viewMonth.year}-${pad2(viewMonth.month + 1)}`;
  const monthLabel = capitalize(
    monthYearFormatter.format(new Date(viewMonth.year, viewMonth.month, 1))
  );
  const monthNameOnly = monthNameFormatter.format(
    new Date(viewMonth.year, viewMonth.month, 1)
  );
  const isCurrentMonth =
    viewMonth.year === todayYM.year && viewMonth.month === todayYM.month;

  // Estadísticas rápidas del mes visible
  const monthStats = useMemo(() => {
    const prefix = `${monthKey}-`;
    let paidDays = 0;
    let totalCents = 0;

    for (const [dateKey, info] of abonosByDate.entries()) {
      if (dateKey.startsWith(prefix)) {
        paidDays += 1;
        totalCents += info.totalCents;
      }
    }

    return { paidDays, total: totalCents / 100 };
  }, [abonosByDate, monthKey]);

  // Celdas del mes (lunes como primer día)
  const { leadingBlanks, days } = useMemo(() => {
    const firstWeekday = new Date(viewMonth.year, viewMonth.month, 1).getDay();
    const blanks = (firstWeekday + 6) % 7;
    const totalDays = new Date(viewMonth.year, viewMonth.month + 1, 0).getDate();

    const list = [];
    for (let day = 1; day <= totalDays; day += 1) {
      list.push({
        day,
        dateKey: toDateKey(viewMonth.year, viewMonth.month, day),
      });
    }

    return { leadingBlanks: blanks, days: list };
  }, [viewMonth.year, viewMonth.month]);

  const selectedDayData = selectedDate
    ? abonosByDate.get(selectedDate) ?? null
    : null;

  const shiftMonth = (delta) => {
    setDirection(delta);
    setSelectedDate(null);
    setViewMonth((prev) => {
      const total = prev.year * 12 + prev.month + delta;
      return {
        year: Math.floor(total / 12),
        month: ((total % 12) + 12) % 12,
      };
    });
  };

  const goToToday = () => {
    const prevTotal = viewMonth.year * 12 + viewMonth.month;
    const nextTotal = todayYM.year * 12 + todayYM.month;
    setDirection(nextTotal >= prevTotal ? 1 : -1);
    setSelectedDate(null);
    setViewMonth(todayYM);
  };

  const handleDayClick = (dateKey, dayData) => {
    if (dayData) {
      setSelectedDate((prev) => (prev === dateKey ? null : dateKey));
      return;
    }

    if (!isPagado) {
      onAddAbono?.(dateKey);
    }
  };

  return (
    <div className="space-y-3">
      {/* Tarjeta principal del calendario */}
      <div className="overflow-hidden rounded-2xl border border-border/60 bg-surface/80 p-3.5 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] sm:p-5">
        {/* Navegación mensual + resumen */}
        <div className="flex items-center justify-between gap-2 pb-3.5">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold tracking-tight text-foreground sm:text-base">
              {monthLabel}
            </h3>
            <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
              {monthStats.paidDays > 0 ? (
                <>
                  {monthStats.paidDays}{' '}
                  {monthStats.paidDays === 1 ? 'día pagado' : 'días pagados'} ·{' '}
                  <span className="font-medium text-primary">
                    {formatCOP(monthStats.total, {
                      decimals: !Number.isInteger(monthStats.total),
                    })}
                  </span>
                </>
              ) : (
                'Sin abonos este mes'
              )}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {!isCurrentMonth && (
              <button
                type="button"
                onClick={goToToday}
                className="mr-0.5 inline-flex min-h-9 items-center rounded-lg border border-border/70 bg-surface-elevated px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                Hoy
              </button>
            )}

            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Mes anterior"
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-border/70 bg-background/50 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Mes siguiente"
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-border/70 bg-background/50 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Cabecera de días de la semana */}
        <div
          className="grid grid-cols-7 gap-1 border-t border-border/50 pb-1.5 pt-3 sm:gap-1.5"
          aria-hidden="true"
        >
          {WEEKDAYS.map((weekday) => (
            <span
              key={weekday}
              className="text-center text-[10px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground"
            >
              {weekday}
            </span>
          ))}
        </div>

        {/* Grilla mensual animada */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={monthKey}
            initial={{ opacity: 0, x: direction > 0 ? 12 : -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction > 0 ? -12 : 12 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            role="grid"
            aria-label={`Calendario de abonos de ${monthLabel}`}
            className="grid grid-cols-7 gap-1 sm:gap-1.5"
          >
            {Array.from({ length: leadingBlanks }).map((_, idx) => (
              <div key={`blank-${idx}`} aria-hidden="true" className="min-h-12" />
            ))}

            {days.map(({ day, dateKey }) => {
              const dayData = abonosByDate.get(dateKey);
              const isPaid = Boolean(dayData);
              const count = dayData?.items.length ?? 0;
              const isSelected = selectedDate === dateKey && isPaid;
              const isToday = dateKey === today;
              const isStart = dateKey === fechaInicio;
              const isDue = dateKey === fechaFin;
              const isOverdueDue = isDue && !isPagado && dateKey < today;
              const isDisabled = !isPaid && isPagado;

              const labelParts = [`${day} de ${monthNameOnly} de ${viewMonth.year}`];
              if (isToday) labelParts.push('hoy');
              if (isStart) labelParts.push('inicio del préstamo');
              if (isDue) labelParts.push('fecha de vencimiento');

              if (isPaid) {
                labelParts.push(
                  `abonado ${formatCOP(dayData.total)}${
                    count > 1 ? ` en ${count} pagos` : ''
                  }. Toca para ver detalle.`
                );
              } else if (!isPagado) {
                labelParts.push('sin abono. Toca para registrar.');
              } else {
                labelParts.push('sin abono.');
              }

              return (
                <button
                  key={dateKey}
                  type="button"
                  disabled={isDisabled}
                  aria-label={labelParts.join(', ')}
                  aria-pressed={isPaid ? isSelected : undefined}
                  onClick={() => handleDayClick(dateKey, dayData)}
                  className={cn(
                    'relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl border px-0.5 py-1.5 transition-all duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60',
                    isPaid
                      ? 'border-primary/35 bg-primary/12 text-foreground hover:border-primary/60 hover:bg-primary/18 active:scale-[0.96]'
                      : isDisabled
                        ? 'cursor-default border-transparent bg-transparent text-subtle-foreground/45'
                        : 'border-transparent bg-background/35 text-muted-foreground hover:border-border/80 hover:bg-foreground/4 hover:text-foreground active:scale-[0.96]',
                    isToday &&
                      !isSelected &&
                      'ring-1 ring-inset ring-foreground/35',
                    isSelected && 'border-primary/70 bg-primary/20 ring-2 ring-primary/50',
                    isDue &&
                      !isPaid &&
                      !isSelected &&
                      (isOverdueDue
                        ? 'border-destructive/45 bg-destructive/8'
                        : 'border-warning/40 bg-warning/8')
                  )}
                >
                  {count > 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1 top-1 text-[9px] font-bold leading-none text-primary tabular-nums"
                    >
                      {count}
                    </span>
                  )}

                  <span
                    className={cn(
                      'text-[13px] leading-none tabular-nums',
                      isPaid || isToday ? 'font-semibold' : 'font-medium',
                      isToday && !isPaid && 'text-foreground',
                      isOverdueDue && !isPaid && 'text-destructive'
                    )}
                  >
                    {day}
                  </span>

                  {isPaid ? (
                    <span
                      aria-hidden="true"
                      className="mt-0.5 inline-flex size-4 items-center justify-center rounded-full bg-primary/20 text-primary"
                    >
                      <Check className="size-2.5 stroke-3" />
                    </span>
                  ) : isDue && !isPagado ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'mt-1 size-1.5 rounded-full',
                        isOverdueDue ? 'bg-destructive' : 'bg-warning'
                      )}
                    />
                  ) : isStart ? (
                    <span
                      aria-hidden="true"
                      className="mt-1 size-1.5 rounded-full bg-muted-foreground/60"
                    />
                  ) : (
                    <span aria-hidden="true" className="mt-0.5 h-4 w-4" />
                  )}
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>

        {/* Leyenda compacta */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border/50 pt-3 text-[11px] text-subtle-foreground">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-flex size-3.5 items-center justify-center rounded-full bg-primary/20 text-primary"
              >
                <Check className="size-2 stroke-3" />
              </span>
              Pagado
            </span>

            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-3 rounded-sm ring-1 ring-inset ring-foreground/40"
              />
              Hoy
            </span>

            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-warning"
              />
              Vence
            </span>
          </div>

          {!isPagado && (
            <span className="text-[11px] text-muted-foreground">
              Toca un día sin pago para registrarlo
            </span>
          )}
        </div>
      </div>

      {/* Detalle desplegable del día pagado seleccionado */}
      <AnimatePresence initial={false}>
        {selectedDate && selectedDayData && (
          <motion.div
            key={selectedDate}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden rounded-2xl border border-primary/30 bg-surface/90 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border/50 px-4 py-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-primary">
                  {formatDateShort(selectedDate)}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
                  {selectedDayData.items.length > 1
                    ? `${selectedDayData.items.length} abonos · Total ${formatCOP(
                        selectedDayData.total,
                        { decimals: !Number.isInteger(selectedDayData.total) }
                      )}`
                    : 'Abono registrado'}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {!isPagado && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onAddAbono?.(selectedDate)}
                    leftIcon={<Plus className="size-3.5" aria-hidden="true" />}
                  >
                    Otro
                  </Button>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedDate(null)}
                  aria-label="Cerrar detalle del día"
                  className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl text-subtle-foreground transition-colors hover:bg-foreground/6 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <ul className="divide-y divide-border/50">
              {selectedDayData.items.map((abono) => {
                const MetodoIcon =
                  abono.metodo_pago === 'TRANSFERENCIA' ? Smartphone : Wallet;

                return (
                  <li
                    key={abono.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-foreground/2"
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
                        <p className="truncate text-xs text-muted-foreground">
                          {METODO_PAGO_LABELS[abono.metodo_pago] ||
                            abono.metodo_pago}
                          {abono.nota ? ` · ${abono.nota}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditAbono?.(abono)}
                        aria-label={`Editar abono de ${formatCOP(abono.monto)}`}
                        className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-subtle-foreground transition-colors hover:bg-foreground/6 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteAbono?.(abono)}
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
