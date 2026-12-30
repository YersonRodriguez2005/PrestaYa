import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { crearAbono } from '@/services/abonos.service';
import { getApiErrorMessage } from '@/api/axios';
import { mapApiErrorsToForm } from '@/utils/mapApiErrorsToForm';
import {
  createAbonoSchema,
  parseMoneyString,
} from '@/utils/schemas/abono.schema';
import {
  formatCOP,
  formatDateShort,
  getTodayBogota,
} from '@/utils/formatters';
import { cn } from '@/utils/cn';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';

const METODO_OPTIONS = [
  { value: 'EFECTIVO', label: 'Efectivo', icon: Wallet },
  { value: 'TRANSFERENCIA', label: 'Transferencia', icon: Smartphone },
];

export default function QuickAbonoModal({
  prestamo,
  defaultFecha,
  open,
  onClose,
  onSuccess,
}) {
  const [formError, setFormError] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);

  const schema = useMemo(
    () =>
      createAbonoSchema({
        maxSaldo: prestamo?.saldo_pendiente,
        minFecha: prestamo?.fecha_inicio,
      }),
    [prestamo?.saldo_pendiente, prestamo?.fecha_inicio]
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
      fecha_pago: getTodayBogota(),
      nota: '',
    },
  });

  useEffect(() => {
    if (!open || !prestamo) return;

    const today = getTodayBogota();
    const candidate = defaultFecha || today;
    const minFecha = prestamo.fecha_inicio;
    const initialDate =
      candidate >= minFecha
        ? candidate
        : today >= minFecha
          ? today
          : minFecha;

    const sugerida = Number(prestamo.valor_cuota_sugerida ?? 0);
    const saldo = Number(prestamo.saldo_pendiente ?? 0);
    const initialMonto =
      prestamo.frecuencia_pago !== 'LIBRE' && sugerida > 0
        ? String(Math.min(sugerida, saldo))
        : '';

    reset({
      monto: initialMonto,
      metodo_pago: 'EFECTIVO',
      fecha_pago: initialDate,
      nota: '',
    });
    setFormError('');
    setShowDatePicker(false);
  }, [open, prestamo, defaultFecha, reset]);

  // eslint-disable-next-line react-hooks/incompatible-library
  const montoRaw = watch('monto');
  const metodoPago = watch('metodo_pago');
  const fechaPago = watch('fecha_pago');

  const montoNumerico = parseMoneyString(montoRaw);
  const saldoActual = Number(prestamo?.saldo_pendiente ?? 0);
  const hasValidMonto = Number.isFinite(montoNumerico) && montoNumerico > 0;
  const nuevoSaldo = hasValidMonto
    ? Math.max(0, Math.round((saldoActual - montoNumerico) * 100) / 100)
    : saldoActual;
  const excedeSaldo =
    hasValidMonto &&
    Math.round((montoNumerico + Number.EPSILON) * 100) >
      Math.round((saldoActual + Number.EPSILON) * 100);
  const liquidaPrestamo =
    hasValidMonto &&
    !excedeSaldo &&
    Math.round((montoNumerico + Number.EPSILON) * 100) ===
      Math.round((saldoActual + Number.EPSILON) * 100);

  const quickChips = useMemo(() => {
    if (!prestamo) return [];

    const saldo = Number(prestamo.saldo_pendiente ?? 0);
    const cuota = Number(prestamo.valor_cuota_sugerida ?? 0);
    const chips = [];

    if (cuota > 0 && cuota < saldo) {
      chips.push({ label: 'Cuota', amount: cuota });
      if (cuota * 2 < saldo) {
        chips.push({ label: '2x cuota', amount: cuota * 2 });
      }
    }

    if (saldo > 0) {
      chips.push({ label: 'Liquidar', amount: saldo });
    }

    return chips;
  }, [prestamo]);

  const handleSelectChip = (amount) => {
    setFormError('');
    setValue('monto', String(amount), {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const onSubmit = async (values) => {
    if (!prestamo) return;
    setFormError('');

    const payload = {
      prestamo_id: prestamo.id,
      monto: parseMoneyString(values.monto),
      metodo_pago: values.metodo_pago,
      fecha_pago: values.fecha_pago,
    };

    if (values.nota && values.nota.trim()) {
      payload.nota = values.nota.trim();
    }

    try {
      const result = await crearAbono(payload);

      if (result.cerrado) {
        toast.success(
          `¡Préstamo de ${prestamo.cliente_nombre} pagado por completo!`
        );
      } else {
        toast.success(
          `Abono de ${formatCOP(payload.monto)} guardado · Saldo ${formatCOP(result.prestamo.saldo_pendiente)}`
        );
      }

      onSuccess?.(result);
      onClose?.();
    } catch (error) {
      const code = error?.response?.data?.error?.code;
      const message = getApiErrorMessage(
        error,
        'No pudimos registrar el abono. Intenta de nuevo.'
      );

      if (code === 'PAYMENT_EXCEEDS_BALANCE') {
        setError('monto', { type: 'server', message });
        toast.error(message);
        return;
      }

      if (code === 'PAYMENT_BEFORE_LOAN_START') {
        setShowDatePicker(true);
        setError('fecha_pago', { type: 'server', message });
        toast.error(message);
        return;
      }

      const mapped = mapApiErrorsToForm(error, setError);
      if (!mapped) {
        setFormError(message);
      }
      toast.error(message);
    }
  };

  const formId = 'quick-abono-form';

  return (
    <Modal
      open={open}
      onClose={isSubmitting ? undefined : onClose}
      closeOnBackdrop={!isSubmitting}
      title="Registrar abono"
      description={prestamo ? prestamo.cliente_nombre : undefined}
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
            className="sm:flex-[1.4]"
          >
            {liquidaPrestamo ? 'Confirmar liquidación' : 'Confirmar abono'}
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
          {/* Resumen mínimo del saldo */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-surface/75 px-3.5 py-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-subtle-foreground">
                Saldo pendiente
              </p>
              <p className="mt-0.5 text-lg font-semibold text-foreground tabular-nums">
                {formatCOP(saldoActual)}
              </p>
            </div>

            {prestamo.vencido ? (
              <Badge variant="danger" dot>
                Vencido
              </Badge>
            ) : (
              <Badge variant="neutral">
                Vence {formatDateShort(prestamo.fecha_fin)}
              </Badge>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs leading-relaxed text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {/* Monto + chips rápidos */}
          <div className="space-y-2.5">
            <Input
              label="Monto a abonar (COP)"
              type="text"
              inputMode="decimal"
              placeholder="Ej. 11000"
              autoComplete="off"
              className="h-12 text-lg font-semibold tabular-nums"
              leftIcon={<span className="text-sm font-semibold">$</span>}
              error={errors.monto?.message}
              {...register('monto')}
            />

            {quickChips.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {quickChips.map((chip) => {
                  const isSelected =
                    hasValidMonto &&
                    Math.round((montoNumerico + Number.EPSILON) * 100) ===
                      Math.round((chip.amount + Number.EPSILON) * 100);

                  return (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => handleSelectChip(chip.amount)}
                      className={cn(
                        'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium tabular-nums transition-all duration-150',
                        'active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                        isSelected
                          ? 'border-primary/40 bg-primary/15 text-primary'
                          : 'border-border/80 bg-surface/60 text-muted-foreground hover:border-primary/35 hover:text-foreground'
                      )}
                    >
                      <span>{chip.label}</span>
                      <span className="text-foreground/90">
                        {formatCOP(chip.amount)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Vista previa del saldo resultante */}
            {hasValidMonto && !excedeSaldo && (
              <div
                className={cn(
                  'flex items-center justify-between rounded-lg px-3 py-2 text-xs tabular-nums',
                  liquidaPrestamo
                    ? 'border border-primary/30 bg-primary/10 text-primary'
                    : 'bg-background/60 text-muted-foreground'
                )}
              >
                {liquidaPrestamo ? (
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                    Este abono cierra el préstamo en {formatCOP(0)}
                  </span>
                ) : (
                  <>
                    <span>Nuevo saldo estimado</span>
                    <span className="font-semibold text-foreground">
                      {formatCOP(nuevoSaldo)}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Método de pago segmentado */}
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
                        layoutId="abono-metodo-pill"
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

          {/* Fecha compacta desplegable */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <Calendar className="size-3.5 text-subtle-foreground" aria-hidden="true" />
                Fecha:{' '}
                <strong className="font-medium text-foreground tabular-nums">
                  {formatDateShort(fechaPago)}
                </strong>
              </span>

              <button
                type="button"
                onClick={() => setShowDatePicker((prev) => !prev)}
                className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              >
                {showDatePicker ? 'Ocultar' : 'Cambiar'}
              </button>
            </div>

            {showDatePicker && (
              <Input
                type="date"
                aria-label="Fecha del abono"
                min={prestamo.fecha_inicio}
                error={errors.fecha_pago?.message}
                {...register('fecha_pago')}
              />
            )}
            {!showDatePicker && errors.fecha_pago?.message && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {errors.fecha_pago.message}
              </p>
            )}
          </div>

          {/* Nota breve opcional */}
          <Input
            label="Nota (opcional)"
            type="text"
            placeholder="Ej. Pagó por Nequi"
            maxLength={150}
            error={errors.nota?.message}
            {...register('nota')}
          />
        </form>
      )}
    </Modal>
  );
}
