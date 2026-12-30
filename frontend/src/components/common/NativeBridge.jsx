import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { useAuth } from '@/context/AuthContext';

const ROOT_PATHS = new Set(['/', '/login', '/register']);

export default function NativeBridge() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoading } = useAuth();

  // Configura barra de estado oscura en dispositivos Android/iOS
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    StatusBar.setBackgroundColor({ color: '#090D12' }).catch(() => {});
    StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
  }, []);

  // Oculta el Splash nativo únicamente cuando AuthContext termina de hidratar
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || isLoading) return undefined;

    const timer = window.setTimeout(() => {
      SplashScreen.hide({ fadeOutDuration: 220 }).catch(() => {});
    }, 60);

    return () => window.clearTimeout(timer);
  }, [isLoading]);

  // Botón físico/gesto Atrás en Android
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;

    let active = true;
    let listenerHandle = null;

    CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      // 1) Si hay un modal / bottom sheet abierto, cerrarlo primero
      const openDialog = document.querySelector('[role="dialog"]');
      if (openDialog) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        return;
      }

      // 2) Si estamos en una ruta secundaria, retroceder en el historial
      if (!ROOT_PATHS.has(location.pathname) && canGoBack) {
        navigate(-1);
        return;
      }

      // 3) Si estamos en /prestamos o /clientes sin historial previo, volver a Inicio
      if (!ROOT_PATHS.has(location.pathname)) {
        navigate('/', { replace: true });
        return;
      }

      // 4) En la pantalla raíz, salir de la app limpiamente
      CapacitorApp.exitApp();
    })
      .then((handle) => {
        if (!active) {
          handle.remove();
          return;
        }
        listenerHandle = handle;
      })
      .catch(() => {});

    return () => {
      active = false;
      listenerHandle?.remove();
    };
  }, [location.pathname, navigate]);

  return null;
}
