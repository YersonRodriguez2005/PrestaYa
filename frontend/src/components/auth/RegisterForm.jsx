import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage } from '@/api/axios';
import { mapApiErrorsToForm } from '@/utils/mapApiErrorsToForm';
import { registerSchema } from '@/utils/schemas/auth.schema';
import { cn } from '@/utils/cn';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

export default function RegisterForm() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      nombre: '',
      email: '',
      password: '',
    },
  });

  // eslint-disable-next-line react-hooks/incompatible-library
  const passwordValue = watch('password') || '';
  const hasMinLength = passwordValue.length >= 8;

  const onSubmit = async (values) => {
    setFormError('');

    try {
      await registerUser(values);
      toast.success('Cuenta creada correctamente');
      navigate('/', { replace: true });
    } catch (error) {
      const code = error?.response?.data?.error?.code;
      const message = getApiErrorMessage(
        error,
        'No pudimos crear la cuenta. Intenta de nuevo.'
      );

      if (code === 'EMAIL_ALREADY_EXISTS') {
        setError('email', { type: 'server', message });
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

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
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
        label="Tu nombre"
        type="text"
        autoComplete="name"
        placeholder="Ej. Carlos Gómez"
        leftIcon={<User className="size-4" />}
        error={errors.nombre?.message}
        {...register('nombre')}
      />

      <Input
        label="Correo electrónico"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="tu@correo.com"
        leftIcon={<Mail className="size-4" />}
        error={errors.email?.message}
        {...register('email')}
      />

      <div className="space-y-2">
        <Input
          label="Contraseña"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          leftIcon={<Lock className="size-4" />}
          error={errors.password?.message}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
              }
              aria-pressed={showPassword}
              className="inline-flex size-9 items-center justify-center rounded-lg text-subtle-foreground transition-colors hover:bg-foreground/6 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          }
          {...register('password')}
        />

        <p
          className={cn(
            'inline-flex items-center gap-1.5 text-xs transition-colors',
            hasMinLength ? 'text-primary' : 'text-subtle-foreground'
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              'inline-flex size-4 items-center justify-center rounded-full border transition-colors',
              hasMinLength
                ? 'border-primary/40 bg-primary/15 text-primary'
                : 'border-border bg-transparent'
            )}
          >
            {hasMinLength && <Check className="size-2.5 stroke-3" />}
          </span>
          Al menos 8 caracteres
        </p>
      </div>

      <Button
        type="submit"
        isLoading={isSubmitting}
        rightIcon={<ArrowRight className="size-4" aria-hidden="true" />}
        className="mt-2 w-full"
      >
        Crear cuenta
      </Button>
    </form>
  );
}
