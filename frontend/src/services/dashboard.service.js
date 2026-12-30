import api from '@/api/axios';

export async function obtenerResumenDashboard(
  { fecha, q, page = 1, limit = 10 } = {},
  { signal } = {}
) {
  const params = { page, limit };

  if (fecha) params.fecha = fecha;
  if (q && q.trim()) params.q = q.trim();

  const { data } = await api.get('/dashboard/resumen', {
    params,
    signal,
  });

  return {
    fecha: data.data.fecha,
    resumen: data.data.resumen,
    prestamos: data.data.prestamos,
    meta: data.meta,
  };
}
