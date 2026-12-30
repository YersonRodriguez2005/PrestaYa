const { pool, query } = require('../config/db');
const AppError = require('../utils/AppError');

const SORT_COLUMNS = {
  nombre: 'LOWER(c.nombre)',
  creado_en: 'c.creado_en',
  saldo_pendiente: 'saldo_pendiente_total',
  prestamos_activos: 'prestamos_activos',
};

const SORT_DIRECTIONS = {
  asc: 'ASC',
  desc: 'DESC',
};

const EDITABLE_FIELDS = ['nombre', 'telefono', 'nota', 'activo'];

const escapeLike = (value) => value.replace(/[\\%_]/g, '\\$&');

const formatClienteResumen = (row) => ({
  id: row.id,
  nombre: row.nombre,
  telefono: row.telefono,
  nota: row.nota,
  activo: row.activo,
  creado_en: row.creado_en,
  total_prestamos: Number(row.total_prestamos ?? 0),
  prestamos_activos: Number(row.prestamos_activos ?? 0),
  saldo_pendiente_total: Number(row.saldo_pendiente_total ?? 0),
});

const formatPrestamoItem = (p) => ({
  id: p.id,
  monto_prestado: Number(p.monto_prestado),
  porcentaje_mensual: Number(p.porcentaje_mensual),
  meses_plazo: Number(p.meses_plazo),
  interes_total: Number(p.interes_total),
  total_a_pagar: Number(p.total_a_pagar),
  frecuencia_pago: p.frecuencia_pago,
  valor_cuota_sugerida:
    p.valor_cuota_sugerida !== null ? Number(p.valor_cuota_sugerida) : null,
  total_abonado: Number(p.total_abonado),
  saldo_pendiente: Number(p.saldo_pendiente),
  cantidad_abonos: Number(p.cantidad_abonos),
  fecha_inicio: p.fecha_inicio,
  fecha_fin: p.fecha_fin,
  estado: p.estado,
});

const listarClientes = async (
  usuarioId,
  { q, activo, page, limit, sortBy, order }
) => {
  const whereClauses = ['c.usuario_id = $1'];
  const params = [usuarioId];
  let idx = 2;

  if (activo === 'true') {
    whereClauses.push('c.activo = TRUE');
  } else if (activo === 'false') {
    whereClauses.push('c.activo = FALSE');
  }

  if (q) {
    params.push(`%${escapeLike(q)}%`);
    whereClauses.push(
      `(c.nombre ILIKE $${idx} ESCAPE '\\' OR COALESCE(c.telefono, '') ILIKE $${idx} ESCAPE '\\')`
    );
    idx += 1;
  }

  const whereSql = whereClauses.join(' AND ');
  const orderExpr = SORT_COLUMNS[sortBy] || SORT_COLUMNS.nombre;
  const orderDir = SORT_DIRECTIONS[order] || SORT_DIRECTIONS.asc;
  const offset = (page - 1) * limit;

  const countSql = `
    SELECT COUNT(*)::INT AS total
    FROM clientes c
    WHERE ${whereSql}
  `;

  const rowsSql = `
    SELECT
      c.id,
      c.nombre,
      c.telefono,
      c.nota,
      c.activo,
      c.creado_en,
      COALESCE(COUNT(v.id), 0)::INT AS total_prestamos,
      COALESCE(COUNT(v.id) FILTER (WHERE v.estado = 'ACTIVO'), 0)::INT AS prestamos_activos,
      COALESCE(SUM(v.saldo_pendiente) FILTER (WHERE v.estado = 'ACTIVO'), 0)::NUMERIC(14, 2) AS saldo_pendiente_total
    FROM clientes c
    LEFT JOIN v_prestamos_resumen v
      ON v.cliente_id = c.id AND v.usuario_id = c.usuario_id
    WHERE ${whereSql}
    GROUP BY c.id
    ORDER BY ${orderExpr} ${orderDir}, c.id ASC
    LIMIT $${idx} OFFSET $${idx + 1}
  `;

  const [countResult, rowsResult] = await Promise.all([
    query(countSql, params),
    query(rowsSql, [...params, limit, offset]),
  ]);

  const total = countResult.rows[0]?.total ?? 0;

  return {
    clientes: rowsResult.rows.map(formatClienteResumen),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const obtenerClientePorId = async (usuarioId, clienteId) => {
  const { rows } = await query(
    `SELECT
       c.id,
       c.nombre,
       c.telefono,
       c.nota,
       c.activo,
       c.creado_en,
       COALESCE(COUNT(v.id), 0)::INT AS total_prestamos,
       COALESCE(COUNT(v.id) FILTER (WHERE v.estado = 'ACTIVO'), 0)::INT AS prestamos_activos,
       COALESCE(SUM(v.saldo_pendiente) FILTER (WHERE v.estado = 'ACTIVO'), 0)::NUMERIC(14, 2) AS saldo_pendiente_total,
       COALESCE(
         json_agg(
           json_build_object(
             'id', v.id,
             'monto_prestado', v.monto_prestado,
             'porcentaje_mensual', v.porcentaje_mensual,
             'meses_plazo', v.meses_plazo,
             'interes_total', v.interes_total,
             'total_a_pagar', v.total_a_pagar,
             'frecuencia_pago', v.frecuencia_pago,
             'valor_cuota_sugerida', v.valor_cuota_sugerida,
             'total_abonado', v.total_abonado,
             'saldo_pendiente', v.saldo_pendiente,
             'cantidad_abonos', v.cantidad_abonos,
             'fecha_inicio', v.fecha_inicio,
             'fecha_fin', v.fecha_fin,
             'estado', v.estado
           )
           ORDER BY
             CASE WHEN v.estado = 'ACTIVO' THEN 0 ELSE 1 END,
             v.fecha_inicio DESC,
             v.id DESC
         ) FILTER (WHERE v.id IS NOT NULL),
         '[]'::json
       ) AS prestamos
     FROM clientes c
     LEFT JOIN v_prestamos_resumen v
       ON v.cliente_id = c.id AND v.usuario_id = c.usuario_id
     WHERE c.id = $1 AND c.usuario_id = $2
     GROUP BY c.id`,
    [clienteId, usuarioId]
  );

  if (rows.length === 0) {
    throw new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND');
  }

  const row = rows[0];
  return {
    ...formatClienteResumen(row),
    prestamos: Array.isArray(row.prestamos)
      ? row.prestamos.map(formatPrestamoItem)
      : [],
  };
};

const crearCliente = async (usuarioId, { nombre, telefono, nota }) => {
  const { rows } = await query(
    `INSERT INTO clientes (usuario_id, nombre, telefono, nota)
     VALUES ($1, $2, $3, $4)
     RETURNING id, nombre, telefono, nota, activo, creado_en`,
    [usuarioId, nombre, telefono ?? null, nota ?? null]
  );

  return rows[0];
};

const buildUpdateParts = (payload) => {
  const setClauses = [];
  const values = [];
  let idx = 1;

  for (const field of EDITABLE_FIELDS) {
    if (payload[field] !== undefined) {
      setClauses.push(`${field} = $${idx}`);
      values.push(payload[field]);
      idx += 1;
    }
  }

  return { setClauses, values, nextIdx: idx };
};

const actualizarCliente = async (usuarioId, clienteId, payload) => {
  const { setClauses, values, nextIdx } = buildUpdateParts(payload);
  const updateSql = `
    UPDATE clientes
    SET ${setClauses.join(', ')}
    WHERE id = $${nextIdx} AND usuario_id = $${nextIdx + 1}
    RETURNING id, nombre, telefono, nota, activo, creado_en
  `;

  // Si se intenta archivar (activo: false), verificamos en transacción que no tenga préstamos activos
  if (payload.activo === false) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const lockResult = await client.query(
        `SELECT id
         FROM clientes
         WHERE id = $1 AND usuario_id = $2
         FOR UPDATE`,
        [clienteId, usuarioId]
      );

      if (lockResult.rowCount === 0) {
        throw new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND');
      }

      const activeLoans = await client.query(
        `SELECT COUNT(*)::INT AS activos
         FROM prestamos
         WHERE cliente_id = $1 AND usuario_id = $2 AND estado = 'ACTIVO'`,
        [clienteId, usuarioId]
      );

      if (activeLoans.rows[0].activos > 0) {
        throw new AppError(
          'No puedes archivar un cliente con préstamos activos',
          409,
          'CLIENT_HAS_ACTIVE_LOANS'
        );
      }

      const { rows } = await client.query(updateSql, [
        ...values,
        clienteId,
        usuarioId,
      ]);

      await client.query('COMMIT');
      return rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  const { rows, rowCount } = await query(updateSql, [
    ...values,
    clienteId,
    usuarioId,
  ]);

  if (rowCount === 0) {
    throw new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND');
  }

  return rows[0];
};

const eliminarCliente = async (usuarioId, clienteId) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const lockResult = await client.query(
      `SELECT id, nombre
       FROM clientes
       WHERE id = $1 AND usuario_id = $2
       FOR UPDATE`,
      [clienteId, usuarioId]
    );

    if (lockResult.rowCount === 0) {
      throw new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND');
    }

    const loanStats = await client.query(
      `SELECT
         COUNT(*)::INT AS total,
         COUNT(*) FILTER (WHERE estado = 'ACTIVO')::INT AS activos
       FROM prestamos
       WHERE cliente_id = $1 AND usuario_id = $2`,
      [clienteId, usuarioId]
    );

    const { total, activos } = loanStats.rows[0];

    if (activos > 0) {
      throw new AppError(
        'No puedes eliminar un cliente con préstamos activos. Primero liquida sus préstamos.',
        409,
        'CLIENT_HAS_ACTIVE_LOANS'
      );
    }

    // Si tiene historial de préstamos pagados, archivamos para conservar reportes y métricas
    if (total > 0) {
      const { rows } = await client.query(
        `UPDATE clientes
         SET activo = FALSE
         WHERE id = $1 AND usuario_id = $2
         RETURNING id, nombre, telefono, nota, activo, creado_en`,
        [clienteId, usuarioId]
      );

      await client.query('COMMIT');
      return {
        action: 'archived',
        message: 'El cliente tiene historial pagado y fue archivado',
        cliente: rows[0],
      };
    }

    // Si nunca tuvo préstamos, borrado físico definitivo
    const { rows } = await client.query(
      `DELETE FROM clientes
       WHERE id = $1 AND usuario_id = $2
       RETURNING id, nombre`,
      [clienteId, usuarioId]
    );

    await client.query('COMMIT');
    return {
      action: 'deleted',
      message: 'Cliente eliminado correctamente',
      cliente: rows[0],
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

module.exports = {
  listarClientes,
  obtenerClientePorId,
  crearCliente,
  actualizarCliente,
  eliminarCliente,
};
