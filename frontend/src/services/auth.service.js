import api from '@/api/axios';

export async function registerRequest(payload, { signal } = {}) {
  const { data } = await api.post('/auth/register', payload, { signal });
  return data.data;
}

export async function loginRequest(payload, { signal } = {}) {
  const { data } = await api.post('/auth/login', payload, { signal });
  return data.data;
}

export async function getMeRequest({ signal } = {}) {
  const { data } = await api.get('/auth/me', { signal });
  return data.data.usuario;
}
