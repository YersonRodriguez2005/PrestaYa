import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { toast } from 'sonner';
import {
  clearStoredToken,
  getApiErrorMessage,
  getStoredToken,
  setStoredToken,
} from '@/api/axios';
import {
  getMeRequest,
  loginRequest,
  registerRequest,
} from '@/services/auth.service';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const hadSessionRef = useRef(false);

  // Hidratación inicial de la sesión si existe un JWT guardado
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    let active = true;

    async function hydrateSession() {
      try {
        const usuario = await getMeRequest({ signal: controller.signal });
        if (!active) return;
        hadSessionRef.current = true;
        setUser(usuario);
      } catch (error) {
        if (!active || error?.code === 'ERR_CANCELED') return;

        const status = error?.response?.status;
        if (status === 401 || status === 404) {
          clearStoredToken();
          hadSessionRef.current = false;
          setUser(null);
        } else {
          // Error temporal de red: evitamos dejar la pantalla bloqueada en skeleton
          setUser(null);
          toast.error(
            getApiErrorMessage(
              error,
              'No pudimos verificar tu sesión. Revisa tu conexión.'
            ),
            { id: 'auth-hydrate-error' }
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    hydrateSession();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  // Escucha desacoplada del interceptor Axios ante respuestas 401
  useEffect(() => {
    const handleUnauthorized = (event) => {
      const shouldNotify = hadSessionRef.current;
      clearStoredToken();
      hadSessionRef.current = false;
      setUser(null);
      setIsLoading(false);

      if (shouldNotify) {
        toast.error(
          event?.detail?.message || 'Tu sesión expiró. Inicia sesión nuevamente.',
          { id: 'auth-expired' }
        );
      }
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const result = await loginRequest(credentials);
    setStoredToken(result.token);
    hadSessionRef.current = true;
    setUser(result.usuario);
    return result.usuario;
  }, []);

  const register = useCallback(async (payload) => {
    const result = await registerRequest(payload);
    setStoredToken(result.token);
    hadSessionRef.current = true;
    setUser(result.usuario);
    return result.usuario;
  }, []);

  const logout = useCallback(() => {
    clearStoredToken();
    hadSessionRef.current = false;
    setUser(null);
    toast.success('Sesión cerrada correctamente', { id: 'auth-logout' });
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider');
  }
  return context;
}
