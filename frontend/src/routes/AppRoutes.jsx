import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import ProtectedRoute, {
  AppShellSkeleton,
} from '@/components/common/ProtectedRoute';
import AppLayout from '@/components/common/AppLayout';

const LoginPage = lazy(() => import('@/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const PrestamosPage = lazy(() => import('@/pages/PrestamosPage'));
const PrestamoDetailPage = lazy(() => import('@/pages/PrestamoDetailPage'));
const ClientesPage = lazy(() => import('@/pages/ClientesPage'));
const ClienteDetailPage = lazy(() => import('@/pages/ClienteDetailPage'));

function getSafeRedirectPath(from) {
  const candidate = from?.pathname;
  if (
    typeof candidate === 'string' &&
    candidate.startsWith('/') &&
    !candidate.startsWith('//') &&
    candidate !== '/login' &&
    candidate !== '/register'
  ) {
    return `${candidate}${from?.search || ''}`;
  }
  return '/';
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <AppShellSkeleton />;
  }

  if (isAuthenticated) {
    return <Navigate to={getSafeRedirectPath(location.state?.from)} replace />;
  }

  return children;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <Routes>
        {/* Rutas públicas */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <RegisterPage />
            </PublicOnlyRoute>
          }
        />

        {/* Rutas protegidas */}
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="/prestamos" element={<PrestamosPage />} />
          <Route path="/prestamos/:id" element={<PrestamoDetailPage />} />
          <Route path="/clientes" element={<ClientesPage />} />
          <Route path="/clientes/:id" element={<ClienteDetailPage />} />
        </Route>

        {/* Fallback limpio */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
