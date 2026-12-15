import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Logo } from '../components/Logo';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { loginSchema, type LoginFormData } from '../schemas/forms';
import { useAuth } from '../hooks/useAuth';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [authError, setAuthError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(data: LoginFormData) {
    setAuthError('');
    try {
      await login(data);
      navigate('/pets');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Erro ao fazer login.');
    }
  }

  return (
    <Layout showPaws showNav={false}>
      <section className="flex w-full max-w-md flex-col items-center gap-6 py-8 text-center">
        <Logo variant="primary" className="text-4xl" />

        <p className="text-sm text-primary md:text-base">Já tem conta? Faça seu login:</p>

        <form onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-col items-center gap-4 text-left">
          <Input id="email" type="email" label="Email" placeholder="Digite seu melhor email" error={errors.email?.message}
            {...register('email')} />
          <Input id="password" type="password" label="Senha" placeholder="Insira sua senha" error={errors.password?.message}
            {...register('password')} />

          {authError && <p className="text-sm text-coral">{authError}</p>}

          <Button type="submit" className="mt-4">
            Entrar
          </Button>
        </form>
      </section>
    </Layout>
  );
}