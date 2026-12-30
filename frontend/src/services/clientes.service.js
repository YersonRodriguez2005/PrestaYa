import api from '@/api/axios';

export async function listarClientes(
  {
    q,
    activo = 'true',
    page = 1,
    limit = 20,
    sortBy = 'nombre',
    order = 'asc',
  } = {},
  { signal } = {}
) {
  const params = { activo, page, limit, sortBy, order };
  if (q && q.trim()) params.q = q.trim();

  const { data } = await api.get('/clientes', { params, signal });

  return {
    clientes: data.data.clientes,
    meta: data.meta,
  };
}

export async function obtenerCliente(id, { signal } = {}) {
  const { data } = await api.get(`/clientes/${id}`, { signal });
  return data.data.cliente;
}

export async function crearCliente(payload, { signal } = {}) {
  const { data } = await api.post('/clientes', payload, { signal });
  return {
    message: data.message,
    cliente: data.data.cliente,
  };
}

export async function actualizarCliente(id, payload, { signal } = {}) {
  const { data } = await api.patch(`/clientes/${id}`, payload, { signal });
  return {
    message: data.message,
    cliente: data.data.cliente,
  };
}

export async function eliminarCliente(id, { signal } = {}) {
  const { data } = await api.delete(`/clientes/${id}`, { signal });
  return {
    message: data.message,
    ...data.data,
  };
}
