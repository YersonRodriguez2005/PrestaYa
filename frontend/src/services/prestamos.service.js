import api from '@/api/axios';

export async function listarPrestamos(
  {
    q,
    estado = 'all',
    frecuencia_pago,
    cliente_id,
    solo_vencidos,
    page = 1,
    limit = 15,
    sortBy = 'fecha_inicio',
    order = 'desc',
  } = {},
  { signal } = {}
) {
  const params = { estado, page, limit, sortBy, order };

  if (q && q.trim()) params.q = q.trim();
  if (frecuencia_pago) params.frecuencia_pago = frecuencia_pago;
  if (cliente_id) params.cliente_id = cliente_id;
  if (solo_vencidos) params.solo_vencidos = 'true';

  const { data } = await api.get('/prestamos', { params, signal });

  return {
    prestamos: data.data.prestamos,
    meta: data.meta,
  };
}

export async function obtenerPrestamo(id, { signal } = {}) {
  const { data } = await api.get(`/prestamos/${id}`, { signal });
  return data.data.prestamo;
}

export async function crearPrestamo(payload, { signal } = {}) {
  const { data } = await api.post('/prestamos', payload, { signal });
  return {
    message: data.message,
    prestamo: data.data.prestamo,
  };
}

export async function actualizarPrestamo(id, payload, { signal } = {}) {
  const { data } = await api.patch(`/prestamos/${id}`, payload, { signal });
  return {
    message: data.message,
    prestamo: data.data.prestamo,
  };
}

export async function eliminarPrestamo(id, { signal } = {}) {
  const { data } = await api.delete(`/prestamos/${id}`, { signal });
  return {
    message: data.message,
    ...data.data,
  };
}
