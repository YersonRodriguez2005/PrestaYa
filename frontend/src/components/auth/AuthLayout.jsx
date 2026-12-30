import { motion } from 'framer-motion';
import BrandMark from '@/components/common/BrandMark';
import { formatCOP } from '@/utils/formatters';

export default function AuthLayout({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}) {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[1.08fr_1fr]">
      {/* Panel editorial solo en escritorio */}
      <aside className="relative hidden overflow-hidden border-r border-border/60 lg:flex lg:flex-col lg:justify-between lg:p-12">
        {/* Retícula técnica ultra sutil */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #f1f5f9 1px, transparent 1px), linear-gradient(to bottom, #f1f5f9 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 size-96 rounded-full bg-primary/15 blur-3xl"
        />

        <div className="relative z-10">
          <BrandMark />
        </div>

        <div className="relative z-10 max-w-md space-y-8">
          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">
              Simple · Rápido · Claro
            </p>
            <h2 className="text-3xl font-semibold leading-tight tracking-[-0.02em] text-foreground">
              Cuentas claras.
              <br />
              Cobro sin rodeos.
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Crea préstamos con interés mensual, registra abonos en un toque y
              revisa en el inicio solo lo que necesitas ver.
            </p>
          </div>

          {/* Muestra minimalista del flujo real */}
          <div className="rounded-2xl border border-border/70 bg-surface/75 p-5 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-subtle-foreground">
                  Ejemplo mensual
                </p>
                <p className="mt-1.5 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {formatCOP(650000)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                  {formatCOP(500000)} · 15% mensual · 2 meses
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary ring-1 ring-inset ring-primary/25 tabular-nums">
                <span className="size-1.5 rounded-full bg-current" />
                {formatCOP(11000)}/día
              </span>
            </div>

            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-background/90">
              <div className="h-full w-2/5 rounded-full bg-primary" />
            </div>

            <div className="mt-2.5 flex items-center justify-between text-xs text-subtle-foreground tabular-nums">
              <span>Abonado {formatCOP(264000)}</span>
              <span>Saldo {formatCOP(386000)}</span>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-subtle-foreground">
          PrestaYa · Control personal de préstamos y abonos en pesos colombianos
        </p>
      </aside>

      {/* Área del formulario (mobile-first) */}
      <main className="flex min-h-dvh flex-col justify-center px-4 pb-safe pt-safe sm:px-6 lg:px-12">
        <div className="mx-auto w-full max-w-sm py-8">
          <div className="mb-8 flex justify-center lg:hidden">
            <BrandMark />
          </div>

          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl border border-border/60 bg-surface/80 p-6 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] sm:p-7"
          >
            <header className="mb-6">
              {eyebrow && (
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
                  {eyebrow}
                </p>
              )}
              <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {subtitle}
                </p>
              )}
            </header>

            {children}
          </motion.section>

          {footer && <div className="mt-5 text-center text-sm">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
