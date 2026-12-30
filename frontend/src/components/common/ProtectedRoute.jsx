import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

export function AppShellSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Cargando PrestaYa"
      className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background px-6"
    >
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute -inset-4 rounded-full bg-primary/15 blur-2xl animate-pulse"
        />
        <img
          src="/logo.jpeg"
          alt="PrestaYa"
          draggable={false}
          className="relative size-20 rounded-2xl border border-white/10 object-cover shadow-2xl shadow-black/60"
        />
      </div>

      <div className="h-0.5 w-24 overflow-hidden rounded-full bg-border/60">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
      </div>

      <span className="sr-only">Cargando aplicación...</span>
    </div>
  );
}

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <AppShellSkeleton />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
