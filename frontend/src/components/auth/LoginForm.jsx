import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage } from '@/api/axios';
import { mapApiErrorsToForm } from '@/utils/mapApiErrorsToForm';
import { loginSchema } from '@/utils/schemas/auth.schema';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';

function getSafeRedirectPath(from) {
  const candidate = from?.pathname;
  if (
    typeof candidate === 'string' &&
    candidate.startsWith('/') &&
    !candidate.startsWith('//') &&
    candidate !== '/login' &&
    candidate !== '/register'
  ) {
    return `${candidate}${from?.search || ''}`;
  }
  return '/';
}

export default function LoginForm() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values) => {
    setFormError('');

    try {
      const usuario = await login(values);
      toast.success(`Hola de nuevo, ${usuario.nombre.split(' ')[0]}`);
      navigate(getSafeRedirectPath(location.state?.from), { replace: true });
    } catch (error) {
      const mapped = mapApiErrorsToForm(error, setError);
      const message = getApiErrorMessage(
        error,
        'No pudimos iniciar sesión. Verifica tus datos.'
      );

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
        label="Correo electrónico"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="tu@correo.com"
        leftIcon={<Mail className="size-4" />}
        error={errors.email?.message}
        {...register('email')}
      />

      <Input
        label="Contraseña"
        type={showPassword ? 'text' : 'password'}
        autoComplete="current-password"
        placeholder="Ingresa tu contraseña"
        leftIcon={<Lock className="size-4" />}
        error={errors.password?.message}
        rightElement={
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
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

      <Button
        type="submit"
        isLoading={isSubmitting}
        rightIcon={<ArrowRight className="size-4" aria-hidden="true" />}
        className="mt-2 w-full"
      >
        Entrar
      </Button>
    </form>
  );
}
