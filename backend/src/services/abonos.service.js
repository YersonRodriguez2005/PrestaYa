const { pool, query } = require('../config/db');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const SORT_COLUMNS = {
  fecha_pago: 'a.fecha_pago',
  monto: 'a.monto',
  creado_en: 'a.creado_en',
};

const SORT_DIRECTIONS = {
  asc: 'ASC',
  desc: 'DESC',
};

const escapeLike = (value) => value.replace(/[\\%_]/g, '\\$&');

const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
const toCents = (value) => Math.round((Number(value) + Number.EPSILON) * 100);

const formatCOP = (value) =>
  new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(value);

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

const formatAbonoConContexto = (row) => ({
  id: row.id,
  prestamo_id: row.prestamo_id,
  cliente_id: row.cliente_id,
  cliente_nombre: row.cliente_nombre,
  cliente_telefono: row.cliente_telefono,
  monto: Number(row.monto),
  fecha_pago: row.fecha_pago,
  metodo_pago: row.metodo_pago,
  nota: row.nota,
  prestamo_estado: row.prestamo_estado,
  prestamo_total_a_pagar: Number(row.prestamo_total_a_pagar),
  prestamo_saldo_pendiente: Number(row.prestamo_saldo_pendiente),
  creado_en: row.creado_en,
});

const formatPrestamoResumen = (row, today) => {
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

const fetchPrestamoResumenTx = async (client, prestamoId, usuarioId, today) => {
  const { rows } = await client.query(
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

  return formatPrestamoResumen(rows[0], today);
};

const listarAbonos = async (
  usuarioId,
  { prestamo_id, cliente_id, fecha, desde, hasta, metodo_pago, q, page, limit, sortBy, order }
) => {
  const whereClauses = ['v.usuario_id = $1'];
  const params = [usuarioId];
  let idx = 2;

  if (prestamo_id) {
    params.push(prestamo_id);
    whereClauses.push(`a.prestamo_id = $${idx}`);
    idx += 1;
  }

  if (cliente_id) {
    params.push(cliente_id);
    whereClauses.push(`v.cliente_id = $${idx}`);
    idx += 1;
  }

  if (fecha) {
    params.push(fecha);
    whereClauses.push(`a.fecha_pago = $${idx}::date`);
    idx += 1;
  } else {
    if (desde) {
      params.push(desde);
      whereClauses.push(`a.fecha_pago >= $${idx}::date`);
      idx += 1;
    }
    if (hasta) {
      params.push(hasta);
      whereClauses.push(`a.fecha_pago <= $${idx}::date`);
      idx += 1;
    }
  }

  if (metodo_pago) {
    params.push(metodo_pago);
    whereClauses.push(`a.metodo_pago = $${idx}`);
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
  const orderExpr = SORT_COLUMNS[sortBy] || SORT_COLUMNS.fecha_pago;
  const orderDir = SORT_DIRECTIONS[order] || SORT_DIRECTIONS.desc;
  const offset = (page - 1) * limit;

  const summarySql = `
    SELECT
      COUNT(*)::INT AS total,
      COALESCE(SUM(a.monto), 0)::NUMERIC(14, 2) AS total_monto
    FROM abonos a
    JOIN v_prestamos_resumen v ON v.id = a.prestamo_id
    WHERE ${whereSql}
  `;

  const rowsSql = `
    SELECT
      a.id,
      a.prestamo_id,
      v.cliente_id,
      v.cliente_nombre,
      v.cliente_telefono,
      a.monto,
      TO_CHAR(a.fecha_pago, 'YYYY-MM-DD') AS fecha_pago,
      a.metodo_pago,
      a.nota,
      v.estado AS prestamo_estado,
      v.total_a_pagar AS prestamo_total_a_pagar,
      v.saldo_pendiente AS prestamo_saldo_pendiente,
      a.creado_en
    FROM abonos a
    JOIN v_prestamos_resumen v ON v.id = a.prestamo_id
    WHERE ${whereSql}
    ORDER BY ${orderExpr} ${orderDir}, a.id DESC
    LIMIT $${idx} OFFSET $${idx + 1}
  `;

  const [summaryResult, rowsResult] = await Promise.all([
    query(summarySql, params),
    query(rowsSql, [...params, limit, offset]),
  ]);

  const total = summaryResult.rows[0]?.total ?? 0;
  const totalMonto = Number(summaryResult.rows[0]?.total_monto ?? 0);

  return {
    abonos: rowsResult.rows.map(formatAbonoConContexto),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      total_monto: totalMonto,
    },
  };
};

const obtenerAbonoPorId = async (usuarioId, abonoId) => {
  const { rows } = await query(
    `SELECT
       a.id,
       a.prestamo_id,
       v.cliente_id,
       v.cliente_nombre,
       v.cliente_telefono,
       a.monto,
       TO_CHAR(a.fecha_pago, 'YYYY-MM-DD') AS fecha_pago,
       a.metodo_pago,
       a.nota,
       v.estado AS prestamo_estado,
       v.total_a_pagar AS prestamo_total_a_pagar,
       v.saldo_pendiente AS prestamo_saldo_pendiente,
       a.creado_en
     FROM abonos a
     JOIN v_prestamos_resumen v ON v.id = a.prestamo_id
     WHERE a.id = $1 AND v.usuario_id = $2`,
    [abonoId, usuarioId]
  );

  if (rows.length === 0) {
    throw new AppError('Abono no encontrado', 404, 'PAYMENT_NOT_FOUND');
  }

  return formatAbonoConContexto(rows[0]);
};

const registrarAbono = async (usuarioId, payload) => {
  const today = getTodayInTimezone();
  const fechaPago = payload.fecha_pago || today;
  const monto = round2(payload.monto);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Bloquea el préstamo para serializar pagos concurrentes
    const lockPrestamo = await client.query(
      `SELECT
         id,
         total_a_pagar,
         TO_CHAR(fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
         estado
       FROM prestamos
       WHERE id = $1 AND usuario_id = $2
       FOR UPDATE`,
      [payload.prestamo_id, usuarioId]
    );

    if (lockPrestamo.rowCount === 0) {
      throw new AppError('Préstamo no encontrado', 404, 'LOAN_NOT_FOUND');
    }

    const prestamoLocked = lockPrestamo.rows[0];

    if (prestamoLocked.estado === 'PAGADO') {
      throw new AppError(
        'Este préstamo ya está pagado en su totalidad',
        409,
        'LOAN_ALREADY_PAID'
      );
    }

    if (fechaPago < prestamoLocked.fecha_inicio) {
      throw new AppError(
        `La fecha del abono no puede ser anterior al inicio del préstamo (${prestamoLocked.fecha_inicio})`,
        400,
        'PAYMENT_BEFORE_LOAN_START'
      );
    }

    const sumBefore = await client.query(
      `SELECT COALESCE(SUM(monto), 0)::NUMERIC(14, 2) AS total_abonado
       FROM abonos
       WHERE prestamo_id = $1`,
      [prestamoLocked.id]
    );

    const totalAPagar = Number(prestamoLocked.total_a_pagar);
    const totalAbonadoAntes = Number(sumBefore.rows[0].total_abonado);
    const saldoPendiente = Math.max(0, round2(totalAPagar - totalAbonadoAntes));

    if (toCents(monto) > toCents(saldoPendiente)) {
      throw new AppError(
        `El abono ($${formatCOP(monto)}) supera el saldo pendiente actual ($${formatCOP(saldoPendiente)})`,
        400,
        'PAYMENT_EXCEEDS_BALANCE',
        { saldo_pendiente: saldoPendiente }
      );
    }

    const insertResult = await client.query(
      `INSERT INTO abonos (prestamo_id, monto, fecha_pago, metodo_pago, nota)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING
         id,
         prestamo_id,
         monto,
         TO_CHAR(fecha_pago, 'YYYY-MM-DD') AS fecha_pago,
         metodo_pago,
         nota,
         creado_en`,
      [
        prestamoLocked.id,
        monto,
        fechaPago,
        payload.metodo_pago,
        payload.nota ?? null,
      ]
    );

    const sumAfter = await client.query(
      `SELECT COALESCE(SUM(monto), 0)::NUMERIC(14, 2) AS total_abonado
       FROM abonos
       WHERE prestamo_id = $1`,
      [prestamoLocked.id]
    );

    const totalAbonadoDespues = Number(sumAfter.rows[0].total_abonado);
    const cerrado = toCents(totalAbonadoDespues) >= toCents(totalAPagar);

    if (cerrado) {
      await client.query(
        `UPDATE prestamos
         SET estado = 'PAGADO'
         WHERE id = $1 AND usuario_id = $2`,
        [prestamoLocked.id, usuarioId]
      );
    }

    const prestamo = await fetchPrestamoResumenTx(
      client,
      prestamoLocked.id,
      usuarioId,
      today
    );

    await client.query('COMMIT');

    const row = insertResult.rows[0];
    return {
      abono: {
        id: row.id,
        prestamo_id: row.prestamo_id,
        monto: Number(row.monto),
        fecha_pago: row.fecha_pago,
        metodo_pago: row.metodo_pago,
        nota: row.nota,
        creado_en: row.creado_en,
      },
      prestamo,
      cerrado,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const actualizarAbono = async (usuarioId, abonoId, payload) => {
  const today = getTodayInTimezone();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Resolver el prestamo_id propietario sin romper el orden de bloqueos
    const refResult = await client.query(
      `SELECT p.id AS prestamo_id
       FROM abonos a
       JOIN prestamos p ON p.id = a.prestamo_id
       WHERE a.id = $1 AND p.usuario_id = $2`,
      [abonoId, usuarioId]
    );

    if (refResult.rowCount === 0) {
      throw new AppError('Abono no encontrado', 404, 'PAYMENT_NOT_FOUND');
    }

    const prestamoId = refResult.rows[0].prestamo_id;

    // 2. Bloquear siempre primero prestamos y luego abonos (previene deadlocks)
    const lockPrestamo = await client.query(
      `SELECT
         id,
         total_a_pagar,
         TO_CHAR(fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
         estado
       FROM prestamos
       WHERE id = $1 AND usuario_id = $2
       FOR UPDATE`,
      [prestamoId, usuarioId]
    );

    const prestamoLocked = lockPrestamo.rows[0];

    const lockAbono = await client.query(
      `SELECT
         id,
         prestamo_id,
         monto,
         TO_CHAR(fecha_pago, 'YYYY-MM-DD') AS fecha_pago,
         metodo_pago,
         nota
       FROM abonos
       WHERE id = $1 AND prestamo_id = $2
       FOR UPDATE`,
      [abonoId, prestamoId]
    );

    if (lockAbono.rowCount === 0) {
      throw new AppError('Abono no encontrado', 404, 'PAYMENT_NOT_FOUND');
    }

    const current = lockAbono.rows[0];
    const nextMonto =
      payload.monto !== undefined ? round2(payload.monto) : Number(current.monto);
    const nextFechaPago = payload.fecha_pago ?? current.fecha_pago;
    const nextMetodo = payload.metodo_pago ?? current.metodo_pago;
    const nextNota = payload.nota !== undefined ? payload.nota : current.nota;

    if (nextFechaPago < prestamoLocked.fecha_inicio) {
      throw new AppError(
        `La fecha del abono no puede ser anterior al inicio del préstamo (${prestamoLocked.fecha_inicio})`,
        400,
        'PAYMENT_BEFORE_LOAN_START'
      );
    }

    const sumOtros = await client.query(
      `SELECT COALESCE(SUM(monto), 0)::NUMERIC(14, 2) AS total_otros
       FROM abonos
       WHERE prestamo_id = $1 AND id <> $2`,
      [prestamoId, abonoId]
    );

    const totalAPagar = Number(prestamoLocked.total_a_pagar);
    const totalOtros = Number(sumOtros.rows[0].total_otros);
    const saldoMaximoPermitido = Math.max(0, round2(totalAPagar - totalOtros));

    if (toCents(nextMonto) > toCents(saldoMaximoPermitido)) {
      throw new AppError(
        `El monto ($${formatCOP(nextMonto)}) supera el máximo permitido para este abono ($${formatCOP(saldoMaximoPermitido)})`,
        400,
        'PAYMENT_EXCEEDS_BALANCE',
        { saldo_maximo_permitido: saldoMaximoPermitido }
      );
    }

    const updateResult = await client.query(
      `UPDATE abonos
       SET
         monto = $1,
         fecha_pago = $2,
         metodo_pago = $3,
         nota = $4
       WHERE id = $5 AND prestamo_id = $6
       RETURNING
         id,
         prestamo_id,
         monto,
         TO_CHAR(fecha_pago, 'YYYY-MM-DD') AS fecha_pago,
         metodo_pago,
         nota,
         creado_en`,
      [nextMonto, nextFechaPago, nextMetodo, nextNota, abonoId, prestamoId]
    );

    const sumAfter = await client.query(
      `SELECT COALESCE(SUM(monto), 0)::NUMERIC(14, 2) AS total_abonado
       FROM abonos
       WHERE prestamo_id = $1`,
      [prestamoId]
    );

    const totalAbonadoDespues = Number(sumAfter.rows[0].total_abonado);
    const nuevoEstado =
      toCents(totalAbonadoDespues) >= toCents(totalAPagar) ? 'PAGADO' : 'ACTIVO';
    const cerrado =
      prestamoLocked.estado === 'ACTIVO' && nuevoEstado === 'PAGADO';
    const reabierto =
      prestamoLocked.estado === 'PAGADO' && nuevoEstado === 'ACTIVO';

    if (nuevoEstado !== prestamoLocked.estado) {
      await client.query(
        `UPDATE prestamos
         SET estado = $1
         WHERE id = $2 AND usuario_id = $3`,
        [nuevoEstado, prestamoId, usuarioId]
      );
    }

    const prestamo = await fetchPrestamoResumenTx(
      client,
      prestamoId,
      usuarioId,
      today
    );

    await client.query('COMMIT');

    const row = updateResult.rows[0];
    return {
      abono: {
        id: row.id,
        prestamo_id: row.prestamo_id,
        monto: Number(row.monto),
        fecha_pago: row.fecha_pago,
        metodo_pago: row.metodo_pago,
        nota: row.nota,
        creado_en: row.creado_en,
      },
      prestamo,
      cerrado,
      reabierto,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const eliminarAbono = async (usuarioId, abonoId) => {
  const today = getTodayInTimezone();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const refResult = await client.query(
      `SELECT p.id AS prestamo_id
       FROM abonos a
       JOIN prestamos p ON p.id = a.prestamo_id
       WHERE a.id = $1 AND p.usuario_id = $2`,
      [abonoId, usuarioId]
    );

    if (refResult.rowCount === 0) {
      throw new AppError('Abono no encontrado', 404, 'PAYMENT_NOT_FOUND');
    }

    const prestamoId = refResult.rows[0].prestamo_id;

    const lockPrestamo = await client.query(
      `SELECT id, total_a_pagar, estado
       FROM prestamos
       WHERE id = $1 AND usuario_id = $2
       FOR UPDATE`,
      [prestamoId, usuarioId]
    );

    const prestamoLocked = lockPrestamo.rows[0];

    const deleteResult = await client.query(
      `DELETE FROM abonos
       WHERE id = $1 AND prestamo_id = $2
       RETURNING
         id,
         prestamo_id,
         monto,
         TO_CHAR(fecha_pago, 'YYYY-MM-DD') AS fecha_pago,
         metodo_pago`,
      [abonoId, prestamoId]
    );

    if (deleteResult.rowCount === 0) {
      throw new AppError('Abono no encontrado', 404, 'PAYMENT_NOT_FOUND');
    }

    const sumAfter = await client.query(
      `SELECT COALESCE(SUM(monto), 0)::NUMERIC(14, 2) AS total_abonado
       FROM abonos
       WHERE prestamo_id = $1`,
      [prestamoId]
    );

    const totalAPagar = Number(prestamoLocked.total_a_pagar);
    const totalAbonadoDespues = Number(sumAfter.rows[0].total_abonado);
    const reabierto =
      prestamoLocked.estado === 'PAGADO' &&
      toCents(totalAbonadoDespues) < toCents(totalAPagar);

    if (reabierto) {
      await client.query(
        `UPDATE prestamos
         SET estado = 'ACTIVO'
         WHERE id = $1 AND usuario_id = $2`,
        [prestamoId, usuarioId]
      );
    }

    const prestamo = await fetchPrestamoResumenTx(
      client,
      prestamoId,
      usuarioId,
      today
    );

    await client.query('COMMIT');

    const deleted = deleteResult.rows[0];
    return {
      abono_eliminado: {
        id: deleted.id,
        prestamo_id: deleted.prestamo_id,
        monto: Number(deleted.monto),
        fecha_pago: deleted.fecha_pago,
        metodo_pago: deleted.metodo_pago,
      },
      prestamo,
      reabierto,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

module.exports = {
  listarAbonos,
  obtenerAbonoPorId,
  registrarAbono,
  actualizarAbono,
  eliminarAbono,
};
