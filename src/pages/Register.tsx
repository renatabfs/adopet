import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Logo } from '../components/Logo';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { registerSchema, type RegisterFormData } from '../schemas/forms';
import { useAuth } from '../hooks/useAuth';

export function Register() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [authError, setAuthError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  async function onSubmit(data: RegisterFormData) {
    setAuthError('');
    try {
      await registerUser({ name: data.name, email: data.email, password: data.password });
      navigate('/pets');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Erro ao cadastrar.');
    }
  }

  return (
    <Layout showPaws showNav={false}>
      <section className="flex w-full max-w-md flex-col items-center gap-6 py-4 text-center">
        <Logo variant="primary" className="text-4xl" />

        <p className="text-sm text-primary md:text-base">
          Ainda não tem cadastro?
          <br />
          Então, antes de buscar seu melhor amigo, precisamos de alguns dados:
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-col items-center gap-4 text-left">
          <Input id="name" label="Nome" placeholder="Digite seu nome completo" error={errors.name?.message}
            {...register('name')} />
          <Input id="email" type="email" label="Email" placeholder="Digite seu melhor email" error={errors.email?.message}
            {...register('email')} />
          <Input id="password" type="password" label="Senha" placeholder="Crie uma senha" error={errors.password?.message}
            {...register('password')} />
          <Input
            id="confirmPassword"
            type="password"
            label="Confirma sua senha"
            placeholder="Repita a senha criada"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          {authError && <p className="text-sm text-coral">{authError}</p>}

          <Button type="submit" className="mt-4">
            Cadastrar!
          </Button>
        </form>
      </section>
    </Layout>
  );
}