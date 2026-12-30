import api from '@/api/axios';

export async function crearAbono(payload, { signal } = {}) {
  const { data } = await api.post('/abonos', payload, { signal });
  return {
    message: data.message,
    ...data.data,
  };
}

export async function actualizarAbono(id, payload, { signal } = {}) {
  const { data } = await api.patch(`/abonos/${id}`, payload, { signal });
  return {
    message: data.message,
    ...data.data,
  };
}

export async function eliminarAbono(id, { signal } = {}) {
  const { data } = await api.delete(`/abonos/${id}`, { signal });
  return {
    message: data.message,
    ...data.data,
  };
}
