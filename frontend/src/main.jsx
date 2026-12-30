import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import App from '@/App';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
      <Toaster
        theme="dark"
        position="top-center"
        richColors
        toastOptions={{
          classNames: {
            toast:
              '!rounded-xl !border !border-border/80 !bg-surface-elevated/95 !text-foreground !backdrop-blur-xl !shadow-xl',
            description: '!text-muted-foreground',
          },
        }}
      />
    </ErrorBoundary>
  </StrictMode>
);
