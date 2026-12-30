import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { AlertCircle, Check, Smartphone, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { actualizarAbono } from '@/services/abonos.service';
import { getApiErrorMessage } from '@/api/axios';
import { mapApiErrorsToForm } from '@/utils/mapApiErrorsToForm';
import {
  createAbonoSchema,
  parseMoneyString,
} from '@/utils/schemas/abono.schema';
import { toCents } from '@/utils/prestamoCalc';
import { formatCOP } from '@/utils/formatters';
import { cn } from '@/utils/cn';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

const METODO_OPTIONS = [
  { value: 'EFECTIVO', label: 'Efectivo', icon: Wallet },
  { value: 'TRANSFERENCIA', label: 'Transferencia', icon: Smartphone },
];

export default function EditarAbonoModal({
  abono,
  prestamo,
  open,
  onClose,
  onSuccess,
}) {
  const [formError, setFormError] = useState('');

  const maxSaldoPermitido = useMemo(() => {
    if (!abono || !prestamo) return undefined;
    const totalCents = toCents(prestamo.total_a_pagar);
    const otrosCents = toCents(prestamo.total_abonado) - toCents(abono.monto);
    return Math.max(0, totalCents - otrosCents) / 100;
  }, [abono, prestamo]);

  const schema = useMemo(
    () =>
      createAbonoSchema({
        maxSaldo: maxSaldoPermitido,
        minFecha: prestamo?.fecha_inicio,
      }),
    [maxSaldoPermitido, prestamo?.fecha_inicio]
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      monto: '',
      metodo_pago: 'EFECTIVO',
      fecha_pago: '',
      nota: '',
    },
  });

  useEffect(() => {
    if (!open || !abono) return;

    reset({
      monto: String(abono.monto),
      metodo_pago: abono.metodo_pago,
      fecha_pago: abono.fecha_pago,
      nota: abono.nota || '',
    });
    setFormError('');
  }, [open, abono, reset]);

  // eslint-disable-next-line react-hooks/incompatible-library
  const metodoPago = watch('metodo_pago');

  const onSubmit = async (values) => {
    if (!abono) return;
    setFormError('');

    const payload = {
      monto: parseMoneyString(values.monto),
      fecha_pago: values.fecha_pago,
      metodo_pago: values.metodo_pago,
      nota: values.nota?.trim() ? values.nota.trim() : null,
    };

    try {
      const result = await actualizarAbono(abono.id, payload);
      if (result.cerrado) {
        toast.success('Abono actualizado. Préstamo pagado por completo.');
      } else if (result.reabierto) {
        toast.success('Abono actualizado. El préstamo volvió a estado ACTIVO.');
      } else {
        toast.success('Abono actualizado correctamente');
      }

      onSuccess?.(result);
      onClose?.();
    } catch (error) {
      const code = error?.response?.data?.error?.code;
      const message = getApiErrorMessage(
        error,
        'No pudimos actualizar el abono.'
      );

      if (code === 'PAYMENT_EXCEEDS_BALANCE') {
        setError('monto', { type: 'server', message });
        toast.error(message);
        return;
      }

      if (code === 'PAYMENT_BEFORE_LOAN_START') {
        setError('fecha_pago', { type: 'server', message });
        toast.error(message);
        return;
      }

      const mapped = mapApiErrorsToForm(error, setError);
      if (!mapped) setFormError(message);
      toast.error(message);
    }
  };

  const formId = 'editar-abono-form';

  return (
    <Modal
      open={open}
      onClose={isSubmitting ? undefined : onClose}
      closeOnBackdrop={!isSubmitting}
      title="Editar abono"
      description={
        maxSaldoPermitido !== undefined
          ? `Máximo permitido para este abono: ${formatCOP(maxSaldoPermitido)}`
          : undefined
      }
      size="sm"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
            className="sm:flex-1"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form={formId}
            isLoading={isSubmitting}
            leftIcon={<Check className="size-4" aria-hidden="true" />}
            className="sm:flex-[1.3]"
          >
            Guardar
          </Button>
        </div>
      }
    >
      {abono && (
        <form
          id={formId}
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs leading-relaxed text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <Input
            label="Monto (COP)"
            type="text"
            inputMode="decimal"
            className="h-12 text-lg font-semibold tabular-nums"
            leftIcon={<span className="text-sm font-semibold">$</span>}
            error={errors.monto?.message}
            {...register('monto')}
          />

          <fieldset className="space-y-1.5">
            <legend className="text-xs font-medium tracking-wide text-muted-foreground">
              Método de pago
            </legend>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-border/80 bg-background/70 p-1">
              {METODO_OPTIONS.map(({ value, label, icon: Icon }) => {
                const active = metodoPago === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setValue('metodo_pago', value, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                    }
                    className={cn(
                      'relative inline-flex min-h-10 items-center justify-center gap-2 rounded-lg text-xs font-medium transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                      active
                        ? 'text-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="edit-abono-metodo-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                        className="absolute inset-0 rounded-lg border border-border bg-surface-elevated shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
                        aria-hidden="true"
                      />
                    )}
                    <Icon
                      className={cn(
                        'relative z-10 size-3.5',
                        active ? 'text-primary' : 'text-subtle-foreground'
                      )}
                      aria-hidden="true"
                    />
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <Input
            label="Fecha del abono"
            type="date"
            min={prestamo?.fecha_inicio}
            error={errors.fecha_pago?.message}
            {...register('fecha_pago')}
          />

          <Input
            label="Nota (opcional)"
            type="text"
            placeholder="Ej. Pago por Nequi"
            maxLength={150}
            error={errors.nota?.message}
            {...register('nota')}
          />
        </form>
      )}
    </Modal>
  );
}
