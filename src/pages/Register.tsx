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
  const [infoMessage, setInfoMessage] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      accountType: 'person',
    },
  });

  const accountType = watch('accountType');

  async function onSubmit(data: RegisterFormData) {
    setAuthError('');
    setInfoMessage('');
    try {
      const result = await registerUser({
        name: data.name,
        email: data.email,
        password: data.password,
        accountType: data.accountType,
        organization:
          data.accountType === 'organization' && data.organizationName?.trim()
            ? {
              organizationName: data.organizationName.trim(),
              legalName: data.legalName?.trim() || undefined,
              documentCnpj: data.documentCnpj?.trim() || undefined,
              websiteUrl: data.websiteUrl?.trim() || undefined,
              instagramHandle: data.instagramHandle?.trim() || undefined,
              publicEmail: data.publicEmail?.trim() || undefined,
              publicPhone: data.publicPhone?.trim() || undefined,
              serviceRegion: data.serviceRegion?.trim() || undefined,
            }
            : undefined,
      });

      if (result.needsEmailConfirmation) {
        setInfoMessage(
          data.accountType === 'organization'
            ? 'Cadastro realizado! Confirme seu e-mail para acessar a conta e completar os dados institucionais da organização.'
            : 'Cadastro realizado! Verifique seu e-mail para confirmar a conta.',
        );
        return;
      }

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

          <div className="flex w-full flex-col gap-1.5">
            <label htmlFor="accountType" className="text-sm font-semibold text-primary md:text-base">
              Tipo de perfil
            </label>
            <select
              id="accountType"
              className="w-full rounded-md bg-gray-light px-4 py-3 text-sm text-gray-dark shadow-sm outline-none focus:ring-2 focus:ring-primary/40"
              {...register('accountType')}
            >
              <option value="person">Pessoa</option>
              <option value="independent_protector">Protetor independente</option>
              <option value="organization">ONG ou organização de proteção animal</option>
            </select>
            {errors.accountType?.message && (
              <p className="text-xs text-coral">{errors.accountType.message}</p>
            )}
          </div>

          {accountType === 'organization' && (
            <div className="flex w-full flex-col gap-3 rounded-lg bg-gray-light p-4">
              <p className="text-xs text-gray-dark">
                Dados institucionais da organização. A verificação não impede a conclusão do cadastro.
              </p>

              <Input
                id="organizationName"
                label="Nome público da organização"
                placeholder="Ex.: Amigos de Patas"
                className="bg-white"
                error={errors.organizationName?.message}
                {...register('organizationName')}
              />
              <Input
                id="legalName"
                label="Razão social / Nome legal (opcional)"
                placeholder="Ex.: Associação Amigos de Patas"
                className="bg-white"
                error={errors.legalName?.message}
                {...register('legalName')}
              />
              <Input
                id="documentCnpj"
                label="CNPJ (opcional)"
                placeholder="00.000.000/0000-00"
                className="bg-white"
                error={errors.documentCnpj?.message}
                {...register('documentCnpj')}
              />
              <Input
                id="publicEmail"
                type="email"
                label="E-mail público (opcional)"
                placeholder="contato@organizacao.org"
                className="bg-white"
                error={errors.publicEmail?.message}
                {...register('publicEmail')}
              />
              <Input
                id="publicPhone"
                type="tel"
                label="Telefone público (opcional)"
                placeholder="(77) 99999-9999"
                className="bg-white"
                {...register('publicPhone')}
              />
              <Input
                id="serviceRegion"
                label="Região de atuação (opcional)"
                placeholder="Ex.: Vitória da Conquista e região"
                className="bg-white"
                {...register('serviceRegion')}
              />
              <Input
                id="websiteUrl"
                label="Site (opcional)"
                placeholder="https://..."
                className="bg-white"
                {...register('websiteUrl')}
              />
              <Input
                id="instagramHandle"
                label="Instagram (opcional)"
                placeholder="@suaorganizacao"
                className="bg-white"
                {...register('instagramHandle')}
              />
            </div>
          )}

          {authError && <p className="text-sm text-coral">{authError}</p>}
          {infoMessage && <p className="text-sm font-medium text-secondary">{infoMessage}</p>}

          <Button type="submit" className="mt-4">
            Cadastrar!
          </Button>

        </form>
      </section>
    </Layout>
  );
}