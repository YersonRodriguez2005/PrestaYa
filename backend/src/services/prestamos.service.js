const { pool, query } = require('../config/db');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const PAGOS_POR_MES = {
  DIARIO: 30,
  SEMANAL: 4,
  QUINCENAL: 2,
  MENSUAL: 1,
};

const SORT_COLUMNS = {
  fecha_inicio: 'v.fecha_inicio',
  fecha_fin: 'v.fecha_fin',
  saldo_pendiente: 'v.saldo_pendiente',
  total_a_pagar: 'v.total_a_pagar',
  cliente_nombre: 'LOWER(v.cliente_nombre)',
  creado_en: 'p.creado_en',
};

const SORT_DIRECTIONS = {
  asc: 'ASC',
  desc: 'DESC',
};

const escapeLike = (value) => value.replace(/[\\%_]/g, '\\$&');

const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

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

const addMonthsToDateString = (dateStr, months) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const totalMonths = year * 12 + (month - 1) + months;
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
};

const calcularTotalAPagar = (montoPrestado, porcentajeMensual, mesesPlazo) => {
  const interes = round2(montoPrestado * (porcentajeMensual / 100) * mesesPlazo);
  return round2(montoPrestado + interes);
};

const calcularCuotaSugerida = (totalAPagar, mesesPlazo, frecuenciaPago) => {
  if (frecuenciaPago === 'LIBRE') return null;

  const numPagos = mesesPlazo * PAGOS_POR_MES[frecuenciaPago];
  const raw = totalAPagar / numPagos;

  if (Number.isInteger(raw)) {
    return raw;
  }

  // En pesos colombianos, redondea al múltiplo de 1.000 superior si supera 1.000
  const rounded = raw >= 1000 ? Math.ceil(raw / 1000) * 1000 : Math.ceil(raw);
  return Math.min(totalAPagar, rounded);
};

const formatPrestamo = (row, today) => {
  const totalAPagar = Number(row.total_a_pagar);
  const totalAbonado = Number(row.total_abonado ?? 0);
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
    porcentaje_mensual: Number(row.porcentaje_mensual),
    meses_plazo: Number(row.meses_plazo),
    interes_total: Number(row.interes_total),
    total_a_pagar: totalAPagar,
    frecuencia_pago: row.frecuencia_pago,
    valor_cuota_sugerida:
      row.valor_cuota_sugerida !== null ? Number(row.valor_cuota_sugerida) : null,
    total_abonado: totalAbonado,
    saldo_pendiente: Number(row.saldo_pendiente),
    porcentaje_pagado: porcentajePagado,
    cantidad_abonos: Number(row.cantidad_abonos ?? 0),
    fecha_inicio: row.fecha_inicio,
    fecha_fin: row.fecha_fin,
    estado: row.estado,
    vencido: row.estado === 'ACTIVO' && row.fecha_fin < today,
    nota: row.nota ?? null,
    creado_en: row.creado_en,
  };
};

const formatAbono = (abono) => ({
  id: abono.id,
  monto: Number(abono.monto),
  fecha_pago: abono.fecha_pago,
  metodo_pago: abono.metodo_pago,
  nota: abono.nota,
  creado_en: abono.creado_en,
});

const listarPrestamos = async (
  usuarioId,
  { q, estado, frecuencia_pago, cliente_id, solo_vencidos, page, limit, sortBy, order }
) => {
  const today = getTodayInTimezone();
  const whereClauses = ['v.usuario_id = $1'];
  const params = [usuarioId];
  let idx = 2;

  if (estado !== 'all') {
    params.push(estado);
    whereClauses.push(`v.estado = $${idx}`);
    idx += 1;
  }

  if (frecuencia_pago) {
    params.push(frecuencia_pago);
    whereClauses.push(`v.frecuencia_pago = $${idx}`);
    idx += 1;
  }

  if (cliente_id) {
    params.push(cliente_id);
    whereClauses.push(`v.cliente_id = $${idx}`);
    idx += 1;
  }

  if (solo_vencidos === 'true') {
    params.push(today);
    whereClauses.push(`v.estado = 'ACTIVO' AND v.fecha_fin < $${idx}::date`);
    idx += 1;
  }

  if (q) {
    params.push(`%${escapeLike(q)}%`);
    whereClauses.push(
      `(v.cliente_nombre ILIKE $${idx} ESCAPE '\\' OR COALESCE(v.cliente_telefono, '') ILIKE $${idx} ESCAPE '\\')`
    );
    idx += 1;
  }

  const whereSql = whereClauses.join(' AND ');
  const orderExpr = SORT_COLUMNS[sortBy] || SORT_COLUMNS.fecha_inicio;
  const orderDir = SORT_DIRECTIONS[order] || SORT_DIRECTIONS.desc;
  const offset = (page - 1) * limit;

  const countSql = `
    SELECT COUNT(*)::INT AS total
    FROM v_prestamos_resumen v
    WHERE ${whereSql}
  `;

  const rowsSql = `
    SELECT
      v.id,
      v.cliente_id,
      v.cliente_nombre,
      v.cliente_telefono,
      v.monto_prestado,
      v.porcentaje_mensual,
      v.meses_plazo,
      v.interes_total,
      v.total_a_pagar,
      v.frecuencia_pago,
      v.valor_cuota_sugerida,
      v.total_abonado,
      v.saldo_pendiente,
      v.cantidad_abonos,
      TO_CHAR(v.fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
      TO_CHAR(v.fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
      v.estado,
      p.nota,
      p.creado_en
    FROM v_prestamos_resumen v
    JOIN prestamos p ON p.id = v.id
    WHERE ${whereSql}
    ORDER BY ${orderExpr} ${orderDir}, v.id DESC
    LIMIT $${idx} OFFSET $${idx + 1}
  `;

  const [countResult, rowsResult] = await Promise.all([
    query(countSql, params),
    query(rowsSql, [...params, limit, offset]),
  ]);

  const total = countResult.rows[0]?.total ?? 0;

  return {
    prestamos: rowsResult.rows.map((row) => formatPrestamo(row, today)),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const obtenerPrestamoPorId = async (usuarioId, prestamoId) => {
  const today = getTodayInTimezone();

  const { rows } = await query(
    `SELECT
       v.id,
       v.cliente_id,
       v.cliente_nombre,
       v.cliente_telefono,
       v.monto_prestado,
       v.porcentaje_mensual,
       v.meses_plazo,
       v.interes_total,
       v.total_a_pagar,
       v.frecuencia_pago,
       v.valor_cuota_sugerida,
       v.total_abonado,
       v.saldo_pendiente,
       v.cantidad_abonos,
       TO_CHAR(v.fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
       TO_CHAR(v.fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
       v.estado,
       p.nota,
       p.creado_en,
       COALESCE(
         (
           SELECT json_agg(
             json_build_object(
               'id', a.id,
               'monto', a.monto,
               'fecha_pago', TO_CHAR(a.fecha_pago, 'YYYY-MM-DD'),
               'metodo_pago', a.metodo_pago,
               'nota', a.nota,
               'creado_en', a.creado_en
             )
             ORDER BY a.fecha_pago DESC, a.id DESC
           )
           FROM abonos a
           WHERE a.prestamo_id = v.id
         ),
         '[]'::json
       ) AS abonos
     FROM v_prestamos_resumen v
     JOIN prestamos p ON p.id = v.id
     WHERE v.id = $1 AND v.usuario_id = $2`,
    [prestamoId, usuarioId]
  );

  if (rows.length === 0) {
    throw new AppError('Préstamo no encontrado', 404, 'LOAN_NOT_FOUND');
  }

  const row = rows[0];
  return {
    ...formatPrestamo(row, today),
    abonos: Array.isArray(row.abonos) ? row.abonos.map(formatAbono) : [],
  };
};

const crearPrestamo = async (usuarioId, payload) => {
  const today = getTodayInTimezone();
  const fechaInicio = payload.fecha_inicio || today;
  const fechaFin =
    payload.fecha_fin || addMonthsToDateString(fechaInicio, payload.meses_plazo);

  if (fechaFin < fechaInicio) {
    throw new AppError(
      'La fecha de finalización no puede ser anterior a la fecha de inicio',
      400,
      'INVALID_DATE_RANGE'
    );
  }

  const totalEstimado = calcularTotalAPagar(
    payload.monto_prestado,
    payload.porcentaje_mensual,
    payload.meses_plazo
  );

  let valorCuotaSugerida;
  if (payload.frecuencia_pago === 'LIBRE') {
    valorCuotaSugerida = null;
  } else if (
    payload.valor_cuota_sugerida !== undefined &&
    payload.valor_cuota_sugerida !== null
  ) {
    valorCuotaSugerida = round2(payload.valor_cuota_sugerida);
  } else {
    valorCuotaSugerida = calcularCuotaSugerida(
      totalEstimado,
      payload.meses_plazo,
      payload.frecuencia_pago
    );
  }

  if (valorCuotaSugerida !== null && valorCuotaSugerida > totalEstimado) {
    throw new AppError(
      'La cuota sugerida no puede superar el total a pagar del préstamo',
      400,
      'INVALID_SUGGESTED_PAYMENT'
    );
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    let cliente;

    if (payload.cliente_id !== undefined) {
      const existing = await client.query(
        `SELECT id, nombre, telefono, activo
         FROM clientes
         WHERE id = $1 AND usuario_id = $2
         FOR SHARE`,
        [payload.cliente_id, usuarioId]
      );

      if (existing.rowCount === 0) {
        throw new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND');
      }

      if (!existing.rows[0].activo) {
        throw new AppError(
          'El cliente está archivado. Reactívalo antes de crearle un préstamo.',
          409,
          'CLIENT_INACTIVE'
        );
      }

      cliente = existing.rows[0];
    } else {
      const created = await client.query(
        `INSERT INTO clientes (usuario_id, nombre, telefono, nota)
         VALUES ($1, $2, $3, $4)
         RETURNING id, nombre, telefono, activo`,
        [
          usuarioId,
          payload.cliente_nombre,
          payload.cliente_telefono ?? null,
          payload.cliente_nota ?? null,
        ]
      );

      cliente = created.rows[0];
    }

    // interes_total y total_a_pagar son columnas GENERATED ALWAYS en PostgreSQL
    const { rows } = await client.query(
      `INSERT INTO prestamos (
         usuario_id,
         cliente_id,
         monto_prestado,
         porcentaje_mensual,
         meses_plazo,
         frecuencia_pago,
         valor_cuota_sugerida,
         fecha_inicio,
         fecha_fin,
         nota
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING
         id,
         cliente_id,
         monto_prestado,
         porcentaje_mensual,
         meses_plazo,
         interes_total,
         total_a_pagar,
         frecuencia_pago,
         valor_cuota_sugerida,
         TO_CHAR(fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
         TO_CHAR(fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
         estado,
         nota,
         creado_en`,
      [
        usuarioId,
        cliente.id,
        round2(payload.monto_prestado),
        round2(payload.porcentaje_mensual),
        payload.meses_plazo,
        payload.frecuencia_pago,
        valorCuotaSugerida,
        fechaInicio,
        fechaFin,
        payload.nota ?? null,
      ]
    );

    await client.query('COMMIT');

    const nuevo = rows[0];
    return formatPrestamo(
      {
        ...nuevo,
        cliente_nombre: cliente.nombre,
        cliente_telefono: cliente.telefono,
        total_abonado: 0,
        saldo_pendiente: nuevo.total_a_pagar,
        cantidad_abonos: 0,
      },
      today
    );
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const actualizarPrestamo = async (usuarioId, prestamoId, payload) => {
  const today = getTodayInTimezone();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const lockResult = await client.query(
      `SELECT
         id,
         meses_plazo,
         total_a_pagar,
         frecuencia_pago,
         valor_cuota_sugerida,
         TO_CHAR(fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
         TO_CHAR(fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
         nota
       FROM prestamos
       WHERE id = $1 AND usuario_id = $2
       FOR UPDATE`,
      [prestamoId, usuarioId]
    );

    if (lockResult.rowCount === 0) {
      throw new AppError('Préstamo no encontrado', 404, 'LOAN_NOT_FOUND');
    }

    const current = lockResult.rows[0];
    const totalAPagar = Number(current.total_a_pagar);
    const nextFechaFin = payload.fecha_fin ?? current.fecha_fin;

    if (nextFechaFin < current.fecha_inicio) {
      throw new AppError(
        'La fecha de finalización no puede ser anterior a la fecha de inicio',
        400,
        'INVALID_DATE_RANGE'
      );
    }

    const nextFrecuencia = payload.frecuencia_pago ?? current.frecuencia_pago;
    let nextCuota;

    if (nextFrecuencia === 'LIBRE') {
      nextCuota = null;
    } else if (payload.valor_cuota_sugerida !== undefined) {
      nextCuota =
        payload.valor_cuota_sugerida !== null
          ? round2(payload.valor_cuota_sugerida)
          : null;
    } else if (
      payload.frecuencia_pago !== undefined &&
      payload.frecuencia_pago !== current.frecuencia_pago
    ) {
      nextCuota = calcularCuotaSugerida(
        totalAPagar,
        Number(current.meses_plazo),
        nextFrecuencia
      );
    } else {
      nextCuota =
        current.valor_cuota_sugerida !== null
          ? Number(current.valor_cuota_sugerida)
          : null;
    }

    if (nextCuota !== null && nextCuota > totalAPagar) {
      throw new AppError(
        'La cuota sugerida no puede superar el total a pagar del préstamo',
        400,
        'INVALID_SUGGESTED_PAYMENT'
      );
    }

    const nextNota = payload.nota !== undefined ? payload.nota : current.nota;

    await client.query(
      `UPDATE prestamos
       SET
         frecuencia_pago = $1,
         valor_cuota_sugerida = $2,
         fecha_fin = $3,
         nota = $4
       WHERE id = $5 AND usuario_id = $6`,
      [nextFrecuencia, nextCuota, nextFechaFin, nextNota, prestamoId, usuarioId]
    );

    const updatedResult = await client.query(
      `SELECT
         v.id,
         v.cliente_id,
         v.cliente_nombre,
         v.cliente_telefono,
         v.monto_prestado,
         v.porcentaje_mensual,
         v.meses_plazo,
         v.interes_total,
         v.total_a_pagar,
         v.frecuencia_pago,
         v.valor_cuota_sugerida,
         v.total_abonado,
         v.saldo_pendiente,
         v.cantidad_abonos,
         TO_CHAR(v.fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
         TO_CHAR(v.fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
         v.estado,
         p.nota,
         p.creado_en
       FROM v_prestamos_resumen v
       JOIN prestamos p ON p.id = v.id
       WHERE v.id = $1 AND v.usuario_id = $2`,
      [prestamoId, usuarioId]
    );

    await client.query('COMMIT');
    return formatPrestamo(updatedResult.rows[0], today);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const eliminarPrestamo = async (usuarioId, prestamoId) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const lockResult = await client.query(
      `SELECT id, cliente_id
       FROM prestamos
       WHERE id = $1 AND usuario_id = $2
       FOR UPDATE`,
      [prestamoId, usuarioId]
    );

    if (lockResult.rowCount === 0) {
      throw new AppError('Préstamo no encontrado', 404, 'LOAN_NOT_FOUND');
    }

    const abonosCount = await client.query(
      `SELECT COUNT(*)::INT AS total
       FROM abonos
       WHERE prestamo_id = $1`,
      [prestamoId]
    );

    const { rows } = await client.query(
      `DELETE FROM prestamos
       WHERE id = $1 AND usuario_id = $2
       RETURNING id, cliente_id`,
      [prestamoId, usuarioId]
    );

    await client.query('COMMIT');

    return {
      prestamo: rows[0],
      abonos_eliminados: abonosCount.rows[0].total,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

module.exports = {
  listarPrestamos,
  obtenerPrestamoPorId,
  crearPrestamo,
  actualizarPrestamo,
  eliminarPrestamo,
};
