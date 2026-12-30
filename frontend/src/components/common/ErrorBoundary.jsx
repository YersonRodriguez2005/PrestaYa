import { Component } from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import { cn } from '@/utils/cn';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary capturó un error:', error, errorInfo);
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.assign('/');
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { fullScreen = true, title = 'Algo salió mal' } = this.props;

    return (
      <div
        role="alert"
        className={cn(
          'flex items-center justify-center p-5 sm:p-6',
          fullScreen ? 'min-h-dvh bg-background' : 'min-h-60 rounded-2xl'
        )}
      >
        <div className="w-full max-w-md rounded-2xl border border-border/60 bg-surface/80 p-6 backdrop-blur-md shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]">
          <div className="inline-flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive ring-1 ring-inset ring-destructive/20">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </div>

          <h2 className="mt-4 text-xl font-semibold tracking-tight text-foreground">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Ocurrió un fallo inesperado en esta vista. Tus préstamos y abonos
            siguen guardados de forma segura en el servidor.
          </p>

          {import.meta.env.DEV && this.state.error?.message && (
            <pre className="mt-4 max-h-28 overflow-auto rounded-lg border border-border/60 bg-background/80 p-3 text-xs text-destructive">
              {this.state.error.message}
            </pre>
          )}

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Reintentar
            </button>

            {fullScreen && (
              <button
                type="button"
                onClick={this.handleGoHome}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface-elevated px-4 text-sm font-medium text-foreground transition-all duration-150 hover:border-primary/40 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <Home className="size-4" aria-hidden="true" />
                Ir al inicio
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
