import { Suspense, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, LogOut, Users, Wallet } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import BrandMark from '@/components/common/BrandMark';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton';
import { cn } from '@/utils/cn';

const NAV_ITEMS = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/prestamos', label: 'Préstamos', icon: Wallet, end: false },
  { to: '/clientes', label: 'Clientes', icon: Users, end: false },
];

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function PageContentSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Cargando vista">
      <div className="space-y-2">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-7 w-44" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <SkeletonCard />
        <SkeletonCard />
      </div>
      <SkeletonCard />
    </div>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const handleConfirmLogout = () => {
    setLogoutModalOpen(false);
    logout();
  };

  return (
    <div className="flex min-h-dvh bg-background">
      {/* Sidebar escritorio */}
      <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-60 md:flex-col md:border-r md:border-border/60 md:bg-surface/65 md:backdrop-blur-xl">
        <div className="px-5 py-6">
          <BrandMark />
        </div>

        <nav
          aria-label="Navegación principal"
          className="flex-1 space-y-1 px-3"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'relative flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors duration-150',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                  isActive
                    ? 'text-foreground'
                    : 'text-muted-foreground hover:bg-foreground/4 hover:text-foreground'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-xl border border-primary/25 bg-primary/10 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={cn(
                      'relative z-10 size-4.5 shrink-0',
                      isActive ? 'text-primary' : 'text-subtle-foreground'
                    )}
                    aria-hidden="true"
                  />
                  <span className="relative z-10">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Perfil y cierre de sesión */}
        <div className="border-t border-border/60 p-3">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-surface-elevated text-xs font-semibold text-foreground">
              {getInitials(user?.nombre)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">
                {user?.nombre || 'Prestamista'}
              </p>
              <p className="truncate text-xs text-subtle-foreground">
                {user?.email || ''}
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLogoutModalOpen(true)}
            leftIcon={<LogOut className="size-4" aria-hidden="true" />}
            className="mt-1 w-full justify-start px-3 text-muted-foreground hover:text-destructive"
          >
            Cerrar sesión
          </Button>
        </div>
      </aside>

      {/* Columna principal */}
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col md:pl-60">
        {/* Barra superior compacta solo móvil */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border/50 bg-background/80 px-4 pb-2.5 pt-safe backdrop-blur-xl md:hidden">
          <BrandMark compact />

          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            aria-label="Cerrar sesión"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-foreground/6 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <LogOut className="size-4.5" aria-hidden="true" />
          </button>
        </header>

        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-5 sm:px-6 md:py-8 md:pb-10">
          <ErrorBoundary fullScreen={false} title="No pudimos cargar esta sección">
            <Suspense fallback={<PageContentSkeleton />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      {/* Navegación inferior fija solo móvil */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border/60 bg-surface/88 pb-safe backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 px-2 pt-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium transition-colors duration-150',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                  isActive ? 'text-primary' : 'text-muted-foreground'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="mobile-nav-indicator"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-primary shadow-[0_0_10px_rgba(16,185,129,0.55)]"
                      aria-hidden="true"
                    />
                  )}
                  <Icon className="size-5" aria-hidden="true" />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Confirmación de salida (Bottom Sheet en móvil / Modal en escritorio) */}
      <Modal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="¿Cerrar sesión?"
        description="Tendrás que ingresar tu correo y contraseña nuevamente para volver a ver tus préstamos."
        size="sm"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => setLogoutModalOpen(false)}
              className="sm:flex-1"
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={handleConfirmLogout}
              leftIcon={<LogOut className="size-4" aria-hidden="true" />}
              className="sm:flex-1"
            >
              Salir
            </Button>
          </div>
        }
      >
        <p className="text-sm text-muted-foreground">
          Cuenta actual:{' '}
          <span className="font-medium text-foreground">{user?.email}</span>
        </p>
      </Modal>
    </div>
  );
}
