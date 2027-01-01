import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { SeoHead } from '@/components/common';
import { Button, Card, Input } from '@/components/ui';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { useAuthStore } from '@/stores/useAuthStore';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialized = useAuthStore((state) => state.initialized);
  const initializing = useAuthStore((state) => state.initializing);
  const initialize = useAuthStore((state) => state.initialize);
  const signIn = useAuthStore((state) => state.signIn);
  const isAdmin = useAuthStore((state) => state.isAdmin);
  const [loginError, setLoginError] = useState('');

  useEffect(() => {
    if (!initialized && !initializing) initialize();
  }, [initialized, initializing, initialize]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (initialized && isAdmin()) {
    return <Navigate to={ROUTE_PATHS.ADMIN_DASHBOARD} replace />;
  }

  const onSubmit = async (values) => {
    setLoginError('');
    try {
      const result = await signIn(values.email, values.password);
      if (result.unauthorized) {
        setLoginError('This account does not have administrator access.');
        navigate(ROUTE_PATHS.ADMIN_UNAUTHORIZED, { replace: true });
        return;
      }
      toast.success('Signed in successfully.');
      navigate(location.state?.from || ROUTE_PATHS.ADMIN_DASHBOARD, { replace: true });
    } catch (error) {
      setLoginError(error?.message || 'Unable to sign in right now.');
    }
  };

  return (
    <>
      <SeoHead title="Admin Login" noindex />
      <Card className="space-y-6 p-7 sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent-hover">
            <LockKeyhole className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-2xl font-extrabold text-ink">Admin Sign In</h1>
          <p className="mt-2 text-sm text-muted">Secure access to the ColorMatic console</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            autoComplete="username"
            required
            error={errors.email?.message}
            {...register('email')}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            error={errors.password?.message}
            {...register('password')}
          />

          {loginError && (
            <div role="alert" className="rounded-control border border-danger/30 bg-danger-soft px-4 py-3 text-xs font-medium text-danger">
              {loginError}
            </div>
          )}

          <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
            <ShieldCheck className="h-4 w-4" />
            Sign In
          </Button>
        </form>
      </Card>
    </>
  );
}
