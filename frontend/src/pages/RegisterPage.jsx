import { Link } from 'react-router-dom';
import AuthLayout from '@/components/auth/AuthLayout';
import RegisterForm from '@/components/auth/RegisterForm';

export default function RegisterPage() {
  return (
    <AuthLayout
      eyebrow="Registro rápido"
      title="Crea tu cuenta"
      subtitle="Solo te tomará unos segundos empezar a llevar tus cobros."
      footer={
        <p className="text-muted-foreground">
          ¿Ya tienes cuenta?{' '}
          <Link
            to="/login"
            className="font-medium text-primary underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            Iniciar sesión
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthLayout>
  );
}
