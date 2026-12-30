import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Check } from 'lucide-react';
import { toast } from 'sonner';
import { actualizarPrestamo } from '@/services/prestamos.service';
import { getApiErrorMessage } from '@/api/axios';
import { mapApiErrorsToForm } from '@/utils/mapApiErrorsToForm';
import { parseMoneyString } from '@/utils/schemas/abono.schema';
import { createUpdatePrestamoSchema } from '@/utils/schemas/prestamo.schema';
import {
  FRECUENCIAS_PAGO,
  calcularCuotaSugerida,
  round2,
} from '@/utils/prestamoCalc';
import { FRECUENCIA_LABELS, formatCOP } from '@/utils/formatters';
import { cn } from '@/utils/cn';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

export default function EditarPrestamoModal({
  prestamo,
  open,
  onClose,
  onSuccess,
}) {
  const [formError, setFormError] = useState('');

  const schema = useMemo(
    () =>
      createUpdatePrestamoSchema({
        totalAPagar: prestamo?.total_a_pagar,
        fechaInicio: prestamo?.fecha_inicio,
      }),
    [prestamo?.total_a_pagar, prestamo?.fecha_inicio]
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      frecuencia_pago: 'DIARIO',
      valor_cuota_sugerida: '',
      fecha_fin: '',
      nota: '',
    },
  });

  useEffect(() => {
    if (!open || !prestamo) return;

    reset({
      frecuencia_pago: prestamo.frecuencia_pago,
      valor_cuota_sugerida:
        prestamo.valor_cuota_sugerida !== null
          ? String(prestamo.valor_cuota_sugerida)
          : '',
      fecha_fin: prestamo.fecha_fin,
      nota: prestamo.nota || '',
    });
    setFormError('');
  }, [open, prestamo, reset]);

  // eslint-disable-next-line react-hooks/incompatible-library
  const frecuenciaPago = watch('frecuencia_pago');

  const handleSelectFrecuencia = (freq) => {
    setValue('frecuencia_pago', freq, { shouldValidate: true, shouldDirty: true });

    if (freq === 'LIBRE') {
      setValue('valor_cuota_sugerida', '', { shouldValidate: true });
      return;
    }

    if (prestamo) {
      const sugerida = calcularCuotaSugerida(
        prestamo.total_a_pagar,
        prestamo.meses_plazo,
        freq
      );
      setValue(
        'valor_cuota_sugerida',
        sugerida !== null ? String(sugerida) : '',
        { shouldValidate: true, shouldDirty: true }
      );
    }
  };

  const sugeridaCalculada = useMemo(() => {
    if (!prestamo || frecuenciaPago === 'LIBRE') return null;
    return calcularCuotaSugerida(
      prestamo.total_a_pagar,
      prestamo.meses_plazo,
      frecuenciaPago
    );
  }, [prestamo, frecuenciaPago]);

  const onSubmit = async (values) => {
    if (!prestamo) return;
    setFormError('');

    const payload = {
      frecuencia_pago: values.frecuencia_pago,
      fecha_fin: values.fecha_fin,
      nota: values.nota?.trim() ? values.nota.trim() : null,
      valor_cuota_sugerida:
        values.frecuencia_pago === 'LIBRE'
          ? null
          : values.valor_cuota_sugerida?.trim()
            ? round2(parseMoneyString(values.valor_cuota_sugerida))
            : null,
    };

    try {
      const { prestamo: updated } = await actualizarPrestamo(prestamo.id, payload);
      toast.success('Préstamo actualizado correctamente');
      onSuccess?.(updated);
      onClose?.();
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        'No pudimos actualizar el préstamo.'
      );
      const mapped = mapApiErrorsToForm(error, setError);
      if (!mapped) setFormError(message);
      toast.error(message);
    }
  };

  const formId = 'editar-prestamo-form';

  return (
    <Modal
      open={open}
      onClose={isSubmitting ? undefined : onClose}
      closeOnBackdrop={!isSubmitting}
      title="Editar préstamo"
      description={
        prestamo
          ? `${prestamo.cliente_nombre} · Total ${formatCOP(prestamo.total_a_pagar)}`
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
            Guardar cambios
          </Button>
        </div>
      }
    >
      {prestamo && (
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

          <p className="rounded-xl border border-border/60 bg-background/50 px-3 py-2 text-xs text-muted-foreground">
            El capital, interés y plazo no se modifican para proteger el historial
            de abonos registrados.
          </p>

          <fieldset className="space-y-1.5">
            <legend className="text-xs font-medium tracking-wide text-muted-foreground">
              Frecuencia de abono
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {FRECUENCIAS_PAGO.map((freq) => {
                const active = frecuenciaPago === freq;
                return (
                  <button
                    key={freq}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectFrecuencia(freq)}
                    className={cn(
                      'min-h-9 rounded-full border px-3 text-xs font-medium transition-all duration-150',
                      'active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                      active
                        ? 'border-primary/40 bg-primary/15 text-primary'
                        : 'border-border/80 bg-surface/60 text-muted-foreground hover:border-primary/35 hover:text-foreground'
                    )}
                  >
                    {FRECUENCIA_LABELS[freq]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {frecuenciaPago !== 'LIBRE' && (
            <Input
              label="Cuota sugerida (COP)"
              type="text"
              inputMode="decimal"
              placeholder={
                sugeridaCalculada ? String(sugeridaCalculada) : 'Ej. 11000'
              }
              hint={
                sugeridaCalculada
                  ? `Sugerida para este plazo: ${formatCOP(sugeridaCalculada)}`
                  : undefined
              }
              className="tabular-nums"
              leftIcon={<span className="text-sm font-semibold">$</span>}
              error={errors.valor_cuota_sugerida?.message}
              {...register('valor_cuota_sugerida')}
            />
          )}

          <Input
            label="Fecha de vencimiento"
            type="date"
            min={prestamo.fecha_inicio}
            error={errors.fecha_fin?.message}
            {...register('fecha_fin')}
          />

          <Input
            label="Nota (opcional)"
            type="text"
            placeholder="Ej. Paga los sábados"
            maxLength={200}
            error={errors.nota?.message}
            {...register('nota')}
          />
        </form>
      )}
    </Modal>
  );
}
