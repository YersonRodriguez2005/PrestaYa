import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Search,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useDebounce } from '@/hooks/useDebounce';
import { listarClientes } from '@/services/clientes.service';
import { crearPrestamo } from '@/services/prestamos.service';
import { getApiErrorMessage } from '@/api/axios';
import { mapApiErrorsToForm } from '@/utils/mapApiErrorsToForm';
import { parseMoneyString } from '@/utils/schemas/abono.schema';
import { createPrestamoSchema } from '@/utils/schemas/prestamo.schema';
import {
  FRECUENCIAS_PAGO,
  FRECUENCIA_SUFIJO,
  addMonthsToDateString,
  calcularResumenPrestamo,
  round2,
} from '@/utils/prestamoCalc';
import {
  FRECUENCIA_LABELS,
  formatCOP,
  formatDateShort,
  getTodayBogota,
} from '@/utils/formatters';
import { cn } from '@/utils/cn';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

const CLIENT_MODES = [
  { value: 'nuevo', label: 'Cliente nuevo', icon: UserPlus },
  { value: 'existente', label: 'Existente', icon: Users },
];

export default function NuevoPrestamoModal({
  open,
  defaultCliente = null,
  onClose,
  onSuccess,
}) {
  const [formError, setFormError] = useState('');
  const [showExtras, setShowExtras] = useState(false);

  // Buscador de clientes existentes
  const [clienteSearch, setClienteSearch] = useState('');
  const debouncedClienteSearch = useDebounce(clienteSearch, 250);
  const [clientesList, setClientesList] = useState([]);
  const [loadingClientes, setLoadingClientes] = useState(false);
  const [selectedClienteObj, setSelectedClienteObj] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createPrestamoSchema),
    defaultValues: {
      cliente_modo: 'nuevo',
      cliente_id: '',
      cliente_nombre: '',
      cliente_telefono: '',
      cliente_nota: '',
      monto_prestado: '',
      porcentaje_mensual: '15',
      meses_plazo: '2',
      frecuencia_pago: 'DIARIO',
      valor_cuota_sugerida: '',
      fecha_inicio: getTodayBogota(),
      fecha_fin: '',
      nota: '',
    },
  });

  useEffect(() => {
    if (!open) return;

    const today = getTodayBogota();
    if (defaultCliente?.id) {
      reset({
        cliente_modo: 'existente',
        cliente_id: String(defaultCliente.id),
        cliente_nombre: '',
        cliente_telefono: '',
        cliente_nota: '',
        monto_prestado: '',
        porcentaje_mensual: '15',
        meses_plazo: '2',
        frecuencia_pago: 'DIARIO',
        valor_cuota_sugerida: '',
        fecha_inicio: today,
        fecha_fin: '',
        nota: '',
      });
      setSelectedClienteObj(defaultCliente);
    } else {
      reset({
        cliente_modo: 'nuevo',
        cliente_id: '',
        cliente_nombre: '',
        cliente_telefono: '',
        cliente_nota: '',
        monto_prestado: '',
        porcentaje_mensual: '15',
        meses_plazo: '2',
        frecuencia_pago: 'DIARIO',
        valor_cuota_sugerida: '',
        fecha_inicio: today,
        fecha_fin: '',
        nota: '',
      });
      setSelectedClienteObj(null);
    }

    setClienteSearch('');
    setFormError('');
    setShowExtras(false);
  }, [open, defaultCliente, reset]);

  // eslint-disable-next-line react-hooks/incompatible-library
  const clienteModo = watch('cliente_modo');
  const clienteIdValue = watch('cliente_id');
  const montoRaw = watch('monto_prestado');
  const tasaRaw = watch('porcentaje_mensual');
  const mesesRaw = watch('meses_plazo');
  const frecuenciaPago = watch('frecuencia_pago');
  const fechaInicio = watch('fecha_inicio');
  const fechaFinCustom = watch('fecha_fin');

  // Cargar clientes activos solo cuando el selector "Existente" está abierto
  useEffect(() => {
    if (!open || clienteModo !== 'existente') return undefined;

    const controller = new AbortController();
    let active = true;

    async function loadClientes() {
      setLoadingClientes(true);
      try {
        const result = await listarClientes(
          {
            q: debouncedClienteSearch.trim() || undefined,
            activo: 'true',
            limit: 15,
            sortBy: 'nombre',
            order: 'asc',
          },
          { signal: controller.signal }
        );
        if (!active) return;
        setClientesList(result.clientes);
      } catch (error) {
        if (!active || error?.code === 'ERR_CANCELED') return;
        setClientesList([]);
      } finally {
        if (active) setLoadingClientes(false);
      }
    }

    loadClientes();

    return () => {
      active = false;
      controller.abort();
    };
  }, [open, clienteModo, debouncedClienteSearch]);

  const calculo = useMemo(
    () =>
      calcularResumenPrestamo({
        montoPrestado: parseMoneyString(montoRaw),
        porcentajeMensual: parseMoneyString(tasaRaw),
        mesesPlazo: /^\d+$/.test(mesesRaw || '') ? Number(mesesRaw) : NaN,
        frecuenciaPago,
      }),
    [montoRaw, tasaRaw, mesesRaw, frecuenciaPago]
  );

  const fechaFinEstimada = useMemo(() => {
    if (fechaFinCustom) return fechaFinCustom;
    if (!fechaInicio || !/^\d+$/.test(mesesRaw || '')) return '';
    return addMonthsToDateString(fechaInicio, Number(mesesRaw));
  }, [fechaInicio, mesesRaw, fechaFinCustom]);

  const handleModeSwitch = (mode) => {
    setFormError('');
    setValue('cliente_modo', mode, { shouldDirty: false });
    clearErrors(['cliente_id', 'cliente_nombre', 'cliente_telefono', 'cliente_nota']);
  };

  const handleSelectCliente = (cliente) => {
    setSelectedClienteObj(cliente);
    setValue('cliente_id', String(cliente.id), {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const onSubmit = async (values) => {
    setFormError('');

    const payload = {
      monto_prestado: round2(parseMoneyString(values.monto_prestado)),
      porcentaje_mensual: round2(parseMoneyString(values.porcentaje_mensual)),
      meses_plazo: Number(values.meses_plazo),
      frecuencia_pago: values.frecuencia_pago,
      fecha_inicio: values.fecha_inicio,
    };

    if (values.cliente_modo === 'existente') {
      payload.cliente_id = Number(values.cliente_id);
    } else {
      payload.cliente_nombre = values.cliente_nombre.trim();
      if (values.cliente_telefono?.trim()) {
        payload.cliente_telefono = values.cliente_telefono.trim();
      }
      if (values.cliente_nota?.trim()) {
        payload.cliente_nota = values.cliente_nota.trim();
      }
    }

    if (values.frecuencia_pago !== 'LIBRE' && values.valor_cuota_sugerida?.trim()) {
      payload.valor_cuota_sugerida = round2(
        parseMoneyString(values.valor_cuota_sugerida)
      );
    }

    if (values.fecha_fin?.trim()) {
      payload.fecha_fin = values.fecha_fin.trim();
    }

    if (values.nota?.trim()) {
      payload.nota = values.nota.trim();
    }

    try {
      const { prestamo } = await crearPrestamo(payload);
      toast.success(
        `Préstamo creado para ${prestamo.cliente_nombre} · Total ${formatCOP(prestamo.total_a_pagar)}`
      );
      onSuccess?.(prestamo);
      onClose?.();
    } catch (error) {
      const code = error?.response?.data?.error?.code;
      const message = getApiErrorMessage(
        error,
        'No pudimos crear el préstamo. Verifica los datos.'
      );

      if (code === 'CLIENT_NOT_FOUND' || code === 'CLIENT_INACTIVE') {
        setError('cliente_id', { type: 'server', message });
        toast.error(message);
        return;
      }

      const mapped = mapApiErrorsToForm(error, setError);
      if (!mapped) {
        setFormError(message);
      } else if (
        error?.response?.data?.error?.details?.some((d) =>
          ['fecha_inicio', 'fecha_fin', 'valor_cuota_sugerida', 'nota'].includes(d.field)
        )
      ) {
        setShowExtras(true);
      }
      toast.error(message);
    }
  };

  const formId = 'nuevo-prestamo-form';
  const sufijo = FRECUENCIA_SUFIJO[frecuenciaPago];

  return (
    <Modal
      open={open}
      onClose={isSubmitting ? undefined : onClose}
      closeOnBackdrop={!isSubmitting}
      title="Nuevo préstamo"
      description="Interés simple mensual con cálculo automático."
      size="md"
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
            className="sm:flex-[1.5]"
          >
            Crear préstamo
          </Button>
        </div>
      }
    >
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

        {/* Selector de modo: Nuevo vs Existente */}
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-border/80 bg-background/70 p-1">
            {CLIENT_MODES.map(({ value, label, icon: Icon }) => {
              const active = clienteModo === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleModeSwitch(value)}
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
                      layoutId="nuevo-cliente-modo-pill"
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

          {clienteModo === 'nuevo' ? (
            <div className="space-y-3">
              <Input
                label="Nombre del cliente"
                type="text"
                placeholder="Ej. Juan Pérez"
                leftIcon={<User className="size-4" />}
                error={errors.cliente_nombre?.message}
                {...register('cliente_nombre')}
              />

              {showExtras && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Teléfono (opcional)"
                    type="tel"
                    inputMode="tel"
                    placeholder="310 555 1234"
                    error={errors.cliente_telefono?.message}
                    {...register('cliente_telefono')}
                  />
                  <Input
                    label="Nota cliente (opcional)"
                    type="text"
                    placeholder="Ej. Local 3"
                    maxLength={150}
                    error={errors.cliente_nota?.message}
                    {...register('cliente_nota')}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {selectedClienteObj && String(selectedClienteObj.id) === clienteIdValue && (
                <div className="flex items-center justify-between rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-xs">
                  <span className="font-medium text-primary">
                    Seleccionado: {selectedClienteObj.nombre}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClienteObj(null);
                      setValue('cliente_id', '', { shouldValidate: true });
                    }}
                    className="font-medium text-foreground/80 underline-offset-4 hover:underline"
                  >
                    Cambiar
                  </button>
                </div>
              )}

              <Input
                label="Buscar cliente guardado"
                type="search"
                value={clienteSearch}
                onChange={(event) => setClienteSearch(event.target.value)}
                placeholder="Nombre o teléfono..."
                leftIcon={<Search className="size-4" />}
                className="[&::-webkit-search-cancel-button]:hidden"
              />

              <div className="max-h-40 overflow-y-auto rounded-xl border border-border/70 bg-background/50 p-1">
                {loadingClientes ? (
                  <div className="space-y-1.5 p-2">
                    <Skeleton className="h-9 w-full" />
                    <Skeleton className="h-9 w-full" />
                  </div>
                ) : clientesList.length > 0 ? (
                  <div className="space-y-1">
                    {clientesList.map((cliente) => {
                      const selected = String(cliente.id) === clienteIdValue;
                      return (
                        <button
                          key={cliente.id}
                          type="button"
                          onClick={() => handleSelectCliente(cliente)}
                          className={cn(
                            'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors',
                            selected
                              ? 'bg-primary/15 text-primary ring-1 ring-inset ring-primary/30'
                              : 'text-foreground hover:bg-foreground/5'
                          )}
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium">{cliente.nombre}</p>
                            {cliente.telefono && (
                              <p className="truncate text-[11px] text-subtle-foreground tabular-nums">
                                {cliente.telefono}
                              </p>
                            )}
                          </div>
                          {selected ? (
                            <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
                          ) : cliente.prestamos_activos > 0 ? (
                            <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                              {cliente.prestamos_activos} act.
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-3 text-center text-xs text-muted-foreground">
                    <p>No encontramos clientes guardados.</p>
                    <button
                      type="button"
                      onClick={() => handleModeSwitch('nuevo')}
                      className="mt-1 font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Crear uno nuevo
                    </button>
                  </div>
                )}
              </div>

              {errors.cliente_id?.message && (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {errors.cliente_id.message}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Los 3 números principales */}
        <div className="space-y-3">
          <Input
            label="Monto prestado (COP)"
            type="text"
            inputMode="decimal"
            placeholder="Ej. 500000"
            autoComplete="off"
            className="h-12 text-lg font-semibold tabular-nums"
            leftIcon={<span className="text-sm font-semibold">$</span>}
            error={errors.monto_prestado?.message}
            {...register('monto_prestado')}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Interés mensual (%)"
              type="text"
              inputMode="decimal"
              placeholder="15"
              autoComplete="off"
              className="tabular-nums"
              rightElement={
                <span className="pr-2.5 text-xs font-semibold text-subtle-foreground">
                  %
                </span>
              }
              error={errors.porcentaje_mensual?.message}
              {...register('porcentaje_mensual')}
            />

            <Input
              label="Plazo (meses)"
              type="text"
              inputMode="numeric"
              placeholder="2"
              autoComplete="off"
              className="tabular-nums"
              error={errors.meses_plazo?.message}
              {...register('meses_plazo')}
            />
          </div>
        </div>

        {/* Frecuencia de abono sugerida */}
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
                  onClick={() =>
                    setValue('frecuencia_pago', freq, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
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

        {/* Panel de Cálculo Mensual en Vivo */}
        <section
          aria-live="polite"
          className="rounded-2xl border border-primary/25 bg-surface/90 p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Total a pagar
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                {calculo.isValid ? formatCOP(calculo.totalAPagar) : '$ 0'}
              </p>
            </div>

            {calculo.isValid && (
              <span className="inline-flex items-center rounded-full bg-primary/12 px-2.5 py-1 text-xs font-semibold text-primary ring-1 ring-inset ring-primary/25 tabular-nums">
                {calculo.cuotaSugerida !== null
                  ? `${formatCOP(calculo.cuotaSugerida)} / ${sufijo}`
                  : 'Abono libre'}
              </span>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground tabular-nums">
            <span>
              Interés:{' '}
              <strong className="font-medium text-foreground">
                {calculo.isValid ? formatCOP(calculo.interesTotal) : '$ 0'}
              </strong>
            </span>

            {fechaFinEstimada && (
              <span>
                Vence:{' '}
                <strong className="font-medium text-foreground">
                  {formatDateShort(fechaFinEstimada)}
                </strong>
              </span>
            )}
          </div>
        </section>

        {/* Opciones extra colapsables para mantener el formulario simple */}
        <div className="border-t border-border/50 pt-3">
          <button
            type="button"
            onClick={() => setShowExtras((prev) => !prev)}
            className="flex w-full items-center justify-between text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <span>Opciones adicionales (fechas, cuota, nota)</span>
            {showExtras ? (
              <ChevronUp className="size-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-4" aria-hidden="true" />
            )}
          </button>

          {showExtras && (
            <div className="mt-3.5 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Fecha de inicio"
                  type="date"
                  error={errors.fecha_inicio?.message}
                  {...register('fecha_inicio')}
                />
                <Input
                  label="Fecha fin (opcional)"
                  type="date"
                  min={fechaInicio || undefined}
                  error={errors.fecha_fin?.message}
                  {...register('fecha_fin')}
                />
              </div>

              {frecuenciaPago !== 'LIBRE' && (
                <Input
                  label="Cuota sugerida personalizada (opcional)"
                  type="text"
                  inputMode="decimal"
                  placeholder={
                    calculo.cuotaSugerida
                      ? `Automática: ${formatCOP(calculo.cuotaSugerida)}`
                      : 'Ej. 11000'
                  }
                  className="tabular-nums"
                  leftIcon={<span className="text-sm font-semibold">$</span>}
                  error={errors.valor_cuota_sugerida?.message}
                  {...register('valor_cuota_sugerida')}
                />
              )}

              <Input
                label="Nota del préstamo (opcional)"
                type="text"
                placeholder="Ej. Entrega en efectivo"
                maxLength={200}
                error={errors.nota?.message}
                {...register('nota')}
              />
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
