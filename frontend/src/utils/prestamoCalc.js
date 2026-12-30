export const FRECUENCIAS_PAGO = [
  'DIARIO',
  'SEMANAL',
  'QUINCENAL',
  'MENSUAL',
  'LIBRE',
];

export const PAGOS_POR_MES = {
  DIARIO: 30,
  SEMANAL: 4,
  QUINCENAL: 2,
  MENSUAL: 1,
};

export const FRECUENCIA_SUFIJO = {
  DIARIO: 'día',
  SEMANAL: 'semana',
  QUINCENAL: 'quincena',
  MENSUAL: 'mes',
  LIBRE: '',
};

export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function toCents(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100);
}

export function addMonthsToDateString(dateStr, months) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
  const m = Number(months);
  if (!Number.isInteger(m) || m < 1) return dateStr;

  const [year, month, day] = dateStr.split('-').map(Number);
  const totalMonths = year * 12 + (month - 1) + m;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = totalMonths % 12;
  const lastDayOfMonth = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0)
  ).getUTCDate();
  const targetDay = Math.min(day, lastDayOfMonth);

  return [
    String(targetYear).padStart(4, '0'),
    String(targetMonth + 1).padStart(2, '0'),
    String(targetDay).padStart(2, '0'),
  ].join('-');
}

export function calcularCuotaSugerida(totalAPagar, mesesPlazo, frecuenciaPago) {
  if (frecuenciaPago === 'LIBRE') return null;

  const factor = PAGOS_POR_MES[frecuenciaPago];
  const meses = Number(mesesPlazo);
  const total = Number(totalAPagar);

  if (!factor || !Number.isInteger(meses) || meses < 1 || !(total > 0)) {
    return null;
  }

  const numPagos = meses * factor;
  const raw = total / numPagos;

  if (Number.isInteger(raw)) {
    return raw;
  }

  const rounded = raw >= 1000 ? Math.ceil(raw / 1000) * 1000 : Math.ceil(raw);
  return Math.min(total, rounded);
}

export function calcularResumenPrestamo({
  montoPrestado,
  porcentajeMensual,
  mesesPlazo,
  frecuenciaPago = 'DIARIO',
}) {
  const capital = Number(montoPrestado);
  const tasa = Number(porcentajeMensual);
  const meses = Number(mesesPlazo);

  const valid =
    Number.isFinite(capital) &&
    capital > 0 &&
    Number.isFinite(tasa) &&
    tasa >= 0 &&
    tasa <= 100 &&
    Number.isInteger(meses) &&
    meses >= 1 &&
    meses <= 60;

  if (!valid) {
    return {
      isValid: false,
      interesTotal: 0,
      totalAPagar: 0,
      cuotaSugerida: null,
      numeroPagos: null,
    };
  }

  const interesTotal = round2(capital * (tasa / 100) * meses);
  const totalAPagar = round2(capital + interesTotal);
  const cuotaSugerida = calcularCuotaSugerida(totalAPagar, meses, frecuenciaPago);
  const numeroPagos =
    frecuenciaPago === 'LIBRE' ? null : meses * PAGOS_POR_MES[frecuenciaPago];

  return {
    isValid: true,
    interesTotal,
    totalAPagar,
    cuotaSugerida,
    numeroPagos,
  };
}
