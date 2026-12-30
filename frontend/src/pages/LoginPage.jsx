import { Link } from 'react-router-dom';
import AuthLayout from '@/components/auth/AuthLayout';
import LoginForm from '@/components/auth/LoginForm';

export default function LoginPage() {
  return (
    <AuthLayout
      eyebrow="Acceso"
      title="Iniciar sesión"
      subtitle="Ingresa para consultar tus préstamos y registrar abonos."
      footer={
        <p className="text-muted-foreground">
          ¿Primera vez aquí?{' '}
          <Link
            to="/register"
            className="font-medium text-primary underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            Crear cuenta
          </Link>
        </p>
      }
    >
      <LoginForm />
    </AuthLayout>
  );
}
