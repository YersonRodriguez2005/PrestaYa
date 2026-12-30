import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Check, FileText, Phone, User } from 'lucide-react';
import { toast } from 'sonner';
import { actualizarCliente, crearCliente } from '@/services/clientes.service';
import { getApiErrorMessage } from '@/api/axios';
import { mapApiErrorsToForm } from '@/utils/mapApiErrorsToForm';
import { clienteSchema } from '@/utils/schemas/cliente.schema';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

export default function ClienteFormModal({
  open,
  cliente = null,
  onClose,
  onSuccess,
}) {
  const isEditing = Boolean(cliente?.id);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(clienteSchema),
    defaultValues: {
      nombre: '',
      telefono: '',
      nota: '',
    },
  });

  useEffect(() => {
    if (!open) return;

    reset({
      nombre: cliente?.nombre || '',
      telefono: cliente?.telefono || '',
      nota: cliente?.nota || '',
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormError('');
  }, [open, cliente, reset]);

  const onSubmit = async (values) => {
    setFormError('');

    const trimmedNombre = values.nombre.trim();
    const trimmedTelefono = values.telefono?.trim() || '';
    const trimmedNota = values.nota?.trim() || '';

    try {
      if (isEditing) {
        const payload = {
          nombre: trimmedNombre,
          telefono: trimmedTelefono || null,
          nota: trimmedNota || null,
        };
        const { cliente: updated } = await actualizarCliente(cliente.id, payload);
        toast.success('Cliente actualizado correctamente');
        onSuccess?.(updated);
      } else {
        const payload = { nombre: trimmedNombre };
        if (trimmedTelefono) payload.telefono = trimmedTelefono;
        if (trimmedNota) payload.nota = trimmedNota;

        const { cliente: created } = await crearCliente(payload);
        toast.success(`${created.nombre} agregado al directorio`);
        onSuccess?.(created);
      }

      onClose?.();
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        isEditing
          ? 'No pudimos actualizar el cliente.'
          : 'No pudimos crear el cliente.'
      );
      const mapped = mapApiErrorsToForm(error, setError);
      if (!mapped) setFormError(message);
      toast.error(message);
    }
  };

  const formId = isEditing ? 'editar-cliente-form' : 'nuevo-cliente-form';

  return (
    <Modal
      open={open}
      onClose={isSubmitting ? undefined : onClose}
      closeOnBackdrop={!isSubmitting}
      title={isEditing ? 'Editar cliente' : 'Nuevo cliente'}
      description={
        isEditing
          ? 'Actualiza los datos de contacto o notas rápidas.'
          : 'Solo necesitas el nombre; el resto es opcional.'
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
            {isEditing ? 'Guardar cambios' : 'Agregar cliente'}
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

        <Input
          label="Nombre completo"
          type="text"
          autoComplete="name"
          placeholder="Ej. María Rodríguez"
          leftIcon={<User className="size-4" />}
          error={errors.nombre?.message}
          {...register('nombre')}
        />

        <Input
          label="Teléfono (opcional)"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="Ej. 310 555 1234"
          leftIcon={<Phone className="size-4" />}
          error={errors.telefono?.message}
          {...register('telefono')}
        />

        <Input
          label="Nota rápida (opcional)"
          type="text"
          placeholder="Ej. Tienda de la esquina"
          maxLength={150}
          leftIcon={<FileText className="size-4" />}
          error={errors.nota?.message}
          {...register('nota')}
        />
      </form>
    </Modal>
  );
}
