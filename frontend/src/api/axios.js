import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'prestamos_auth_token';

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Almacenamiento no disponible
  }
}

export function clearStoredToken() {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Almacenamiento no disponible
  }
}

const rawBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

const api = axios.create({
  baseURL: rawBaseUrl.replace(/\/+$/, ''),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register'];

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error) || error?.code === 'ERR_CANCELED') {
      return Promise.reject(error);
    }

    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isPublicAuthCall = PUBLIC_AUTH_PATHS.some((path) => url.includes(path));

    if (status === 401 && !isPublicAuthCall && !error?.config?.skipAuthEvent) {
      clearStoredToken();
      window.dispatchEvent(
        new CustomEvent('auth:unauthorized', {
          detail: {
            code: error?.response?.data?.error?.code || 'UNAUTHORIZED',
            message:
              error?.response?.data?.error?.message ||
              'Tu sesión expiró. Inicia sesión nuevamente.',
          },
        })
      );
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(
  error,
  fallback = 'Ocurrió un error al comunicarse con el servidor'
) {
  if (error?.code === 'ECONNABORTED') {
    return 'La conexión tardó demasiado. Verifica tu red e intenta de nuevo.';
  }
  if (!error?.response) {
    return 'Sin conexión con el servidor. Revisa tu internet o la URL de la API.';
  }
  return error.response?.data?.error?.message || fallback;
}

export default api;
