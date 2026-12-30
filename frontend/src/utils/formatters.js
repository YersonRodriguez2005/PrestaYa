const copIntegerFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const copDecimalFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const shortDateFormatter = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const compactDateFormatter = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit',
  month: 'short',
});

export function formatCOP(value, { decimals = false } = {}) {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return '$ 0';
  return decimals ? copDecimalFormatter.format(num) : copIntegerFormatter.format(num);
}

export function getTodayBogota() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

function parseDateOnly(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  if (!match) return null;
  const [, year, month, day] = match;
  return new Date(Number(year), Number(month) - 1, Number(day));
}

export function formatDateShort(dateStr) {
  const date = parseDateOnly(dateStr);
  if (!date) return '—';
  return shortDateFormatter.format(date).replace('.', '');
}

export function formatDateCompact(dateStr) {
  const date = parseDateOnly(dateStr);
  if (!date) return '—';
  return compactDateFormatter.format(date).replace('.', '');
}

export const FRECUENCIA_LABELS = {
  DIARIO: 'Diario',
  SEMANAL: 'Semanal',
  QUINCENAL: 'Quincenal',
  MENSUAL: 'Mensual',
  LIBRE: 'Libre',
};

export const METODO_PAGO_LABELS = {
  EFECTIVO: 'Efectivo',
  TRANSFERENCIA: 'Transferencia',
};
