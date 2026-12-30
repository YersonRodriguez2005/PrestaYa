const { query } = require('../config/db');
const env = require('../config/env');

const escapeLike = (value) => value.replace(/[\\%_]/g, '\\$&');

const round2 = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const getTodayInTimezone = (timeZone = env.APP_TIMEZONE) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${map.year}-${map.month}-${map.day}`;
};

const formatPrestamoDashboard = (row, fechaReferencia) => {
  const totalAPagar = Number(row.total_a_pagar);
  const totalAbonado = Number(row.total_abonado ?? 0);
  const abonadoHoy = Number(row.abonado_hoy ?? 0);
  const porcentajePagado =
    totalAPagar > 0
      ? Math.min(100, round2((totalAbonado / totalAPagar) * 100))
      : 100;

  return {
    id: row.id,
    cliente_id: row.cliente_id,
    cliente_nombre: row.cliente_nombre,
    cliente_telefono: row.cliente_telefono,
    monto_prestado: Number(row.monto_prestado),
    total_a_pagar: totalAPagar,
    frecuencia_pago: row.frecuencia_pago,
    valor_cuota_sugerida:
      row.valor_cuota_sugerida !== null ? Number(row.valor_cuota_sugerida) : null,
    total_abonado: totalAbonado,
    saldo_pendiente: Number(row.saldo_pendiente),
    porcentaje_pagado: porcentajePagado,
    fecha_inicio: row.fecha_inicio,
    fecha_fin: row.fecha_fin,
    estado: row.estado,
    vencido: row.estado === 'ACTIVO' && row.fecha_fin < fechaReferencia,
    abonado_hoy: abonadoHoy,
    pago_hoy: abonadoHoy > 0,
  };
};

const obtenerResumen = async (usuarioId, { fecha, q, page, limit }) => {
  const fechaReferencia = fecha || getTodayInTimezone();
  const offset = (page - 1) * limit;

  // 1. Consulta de las 4 métricas globales (sin verse afectadas por el buscador q)
  const summarySql = `
    SELECT
      COALESCE(
        (
          SELECT SUM(a.monto)::NUMERIC(14, 2)
          FROM abonos a
          JOIN prestamos p ON p.id = a.prestamo_id
          WHERE p.usuario_id = $1
            AND a.fecha_pago = $2::date
        ),
        0
      )::NUMERIC(14, 2) AS recaudado_hoy,
      COALESCE(
        SUM(v.monto_prestado) FILTER (WHERE v.estado = 'ACTIVO'),
        0
      )::NUMERIC(14, 2) AS capital_prestado,
      COALESCE(
        SUM(v.saldo_pendiente) FILTER (WHERE v.estado = 'ACTIVO'),
        0
      )::NUMERIC(14, 2) AS saldo_por_cobrar,
      COUNT(*) FILTER (WHERE v.estado = 'ACTIVO')::INT AS prestamos_activos
    FROM v_prestamos_resumen v
    WHERE v.usuario_id = $1
  `;

  // 2. Lista paginada de préstamos activos para la pantalla principal
  const hasSearch = Boolean(q);
  const searchPattern = hasSearch ? `%${escapeLike(q)}%` : null;

  const rowsWhereSql = hasSearch
    ? `v.usuario_id = $1
       AND v.estado = 'ACTIVO'
       AND (
         v.cliente_nombre ILIKE $3 ESCAPE '\\'
         OR COALESCE(v.cliente_telefono, '') ILIKE $3 ESCAPE '\\'
       )`
    : `v.usuario_id = $1
       AND v.estado = 'ACTIVO'`;

  const limitPlaceholder = hasSearch ? '$4' : '$3';
  const offsetPlaceholder = hasSearch ? '$5' : '$4';

  const rowsSql = `
    SELECT
      v.id,
      v.cliente_id,
      v.cliente_nombre,
      v.cliente_telefono,
      v.monto_prestado,
      v.total_a_pagar,
      v.frecuencia_pago,
      v.valor_cuota_sugerida,
      v.total_abonado,
      v.saldo_pendiente,
      TO_CHAR(v.fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
      TO_CHAR(v.fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
      v.estado,
      COALESCE(ah.monto_hoy, 0)::NUMERIC(14, 2) AS abonado_hoy
    FROM v_prestamos_resumen v
    LEFT JOIN (
      SELECT
        a.prestamo_id,
        SUM(a.monto)::NUMERIC(14, 2) AS monto_hoy
      FROM abonos a
      JOIN prestamos p ON p.id = a.prestamo_id
      WHERE p.usuario_id = $1
        AND a.fecha_pago = $2::date
      GROUP BY a.prestamo_id
    ) ah ON ah.prestamo_id = v.id
    WHERE ${rowsWhereSql}
    ORDER BY
      (v.fecha_fin < $2::date) DESC,
      (COALESCE(ah.monto_hoy, 0) > 0) ASC,
      v.fecha_inicio DESC,
      v.id DESC
    LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}
  `;

  const rowsParams = hasSearch
    ? [usuarioId, fechaReferencia, searchPattern, limit, offset]
    : [usuarioId, fechaReferencia, limit, offset];

  const countPromise = hasSearch
    ? query(
        `SELECT COUNT(*)::INT AS total
         FROM v_prestamos_resumen v
         WHERE v.usuario_id = $1
           AND v.estado = 'ACTIVO'
           AND (
             v.cliente_nombre ILIKE $2 ESCAPE '\\'
             OR COALESCE(v.cliente_telefono, '') ILIKE $2 ESCAPE '\\'
           )`,
        [usuarioId, searchPattern]
      )
    : null;

  const [summaryResult, rowsResult, countResult] = await Promise.all([
    query(summarySql, [usuarioId, fechaReferencia]),
    query(rowsSql, rowsParams),
    countPromise,
  ]);

  const kpis = summaryResult.rows[0];
  const resumen = {
    recaudado_hoy: Number(kpis.recaudado_hoy ?? 0),
    capital_prestado: Number(kpis.capital_prestado ?? 0),
    saldo_por_cobrar: Number(kpis.saldo_por_cobrar ?? 0),
    prestamos_activos: Number(kpis.prestamos_activos ?? 0),
  };

  const total = hasSearch
    ? countResult.rows[0]?.total ?? 0
    : resumen.prestamos_activos;

  return {
    fecha: fechaReferencia,
    resumen,
    prestamos: rowsResult.rows.map((row) =>
      formatPrestamoDashboard(row, fechaReferencia)
    ),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

module.exports = {
  obtenerResumen,
};
