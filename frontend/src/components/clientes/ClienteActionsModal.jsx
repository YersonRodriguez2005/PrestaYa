import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { actualizarCliente, eliminarCliente } from '@/services/clientes.service';
import { getApiErrorMessage } from '@/api/axios';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';

const MODAL_META = {
  archive: {
    title: '¿Archivar cliente?',
    description:
      'Dejará de aparecer en la lista activa y no podrás crearle nuevos préstamos hasta reactivarlo.',
  },
  reactivate: {
    title: '¿Reactivar cliente?',
    description:
      'Volverá a estar disponible para crearle nuevos préstamos desde cualquier vista.',
  },
  delete: {
    title: '¿Eliminar cliente?',
    description: 'Esta acción borra el registro de forma permanente.',
  },
};

export default function ClienteActionsModal({
  cliente,
  mode,
  onClose,
  onSwitchMode,
  onSuccess,
}) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [conflictCode, setConflictCode] = useState('');
  const [conflictMessage, setConflictMessage] = useState('');

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConflictCode('');
    setConflictMessage('');
    setIsProcessing(false);
  }, [mode, cliente?.id]);

  if (!cliente || !mode) return null;

  const meta = MODAL_META[mode];
  const activosCount = Number(cliente.prestamos_activos ?? 0);
  const blockedByActiveLoans =
    (mode === 'archive' || mode === 'delete') && activosCount > 0;

  const handleConfirm = async () => {
    setIsProcessing(true);
    setConflictCode('');
    setConflictMessage('');

    try {
      if (mode === 'archive') {
        const { cliente: updated } = await actualizarCliente(cliente.id, {
          activo: false,
        });
        toast.success(`${cliente.nombre} fue archivado`);
        onSuccess?.({ action: 'archive', cliente: updated });
        onClose?.();
        return;
      }

      if (mode === 'reactivate') {
        const { cliente: updated } = await actualizarCliente(cliente.id, {
          activo: true,
        });
        toast.success(`${cliente.nombre} fue reactivado`);
        onSuccess?.({ action: 'reactivate', cliente: updated });
        onClose?.();
        return;
      }

      if (mode === 'delete') {
        await eliminarCliente(cliente.id);
        toast.success(`${cliente.nombre} eliminado permanentemente`);
        onSuccess?.({ action: 'delete' });
        onClose?.();
      }
    } catch (error) {
      const code = error?.response?.data?.error?.code || '';
      const message = getApiErrorMessage(
        error,
        'No pudimos completar la acción. Intenta nuevamente.'
      );
      setConflictCode(code);
      setConflictMessage(message);
      toast.error(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const showSwitchToArchive =
    mode === 'delete' && conflictCode === 'CLIENT_HAS_LOAN_HISTORY';

  return (
    <Modal
      open={Boolean(mode)}
      onClose={isProcessing ? undefined : onClose}
      closeOnBackdrop={!isProcessing}
      title={meta.title}
      description={meta.description}
      size="sm"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={isProcessing}
            className="sm:flex-1"
          >
            {blockedByActiveLoans ? 'Entendido' : 'Cancelar'}
          </Button>

          {blockedByActiveLoans || conflictCode === 'CLIENT_HAS_ACTIVE_LOANS' ? (
            <Link
              to={`/prestamos?cliente_id=${cliente.id}`}
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 active:scale-[0.98] sm:flex-[1.3]"
            >
              Ver préstamos
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ) : showSwitchToArchive ? (
            <Button
              variant="secondary"
              onClick={() => onSwitchMode?.('archive')}
              leftIcon={<Archive className="size-4" aria-hidden="true" />}
              className="sm:flex-[1.4]"
            >
              Archivar en su lugar
            </Button>
          ) : mode === 'reactivate' ? (
            <Button
              isLoading={isProcessing}
              onClick={handleConfirm}
              leftIcon={<RotateCcw className="size-4" aria-hidden="true" />}
              className="sm:flex-[1.3]"
            >
              Reactivar
            </Button>
          ) : mode === 'archive' ? (
            <Button
              variant="secondary"
              isLoading={isProcessing}
              onClick={handleConfirm}
              leftIcon={<Archive className="size-4" aria-hidden="true" />}
              className="sm:flex-[1.3]"
            >
              Archivar
            </Button>
          ) : (
            <Button
              variant="danger"
              isLoading={isProcessing}
              onClick={handleConfirm}
              leftIcon={<Trash2 className="size-4" aria-hidden="true" />}
              className="sm:flex-[1.3]"
            >
              Eliminar
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Cliente:{' '}
          <strong className="font-medium text-foreground">
            {cliente.nombre}
          </strong>
        </p>

        {blockedByActiveLoans && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs leading-relaxed text-warning"
          >
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              Tiene {activosCount}{' '}
              {activosCount === 1 ? 'préstamo activo' : 'préstamos activos'}.
              Primero liquídalos o elimínalos antes de{' '}
              {mode === 'archive' ? 'archivar' : 'eliminar'} este cliente.
            </span>
          </div>
        )}

        {!blockedByActiveLoans && conflictMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs leading-relaxed text-warning"
          >
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              {showSwitchToArchive
                ? 'Este cliente ya tiene préstamos en el historial y no puede eliminarse. Puedes archivarlo para ocultarlo sin perder tus cuentas.'
                : conflictMessage}
            </span>
          </div>
        )}
      </div>
    </Modal>
  );
}
