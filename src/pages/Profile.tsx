import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { User } from 'lucide-react';
import { Layout } from '../components/Layout';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { profileSchema, type ProfileFormData } from '../schemas/forms';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/authService';
import type { VerificationRequest } from '../types/auth';

export function Profile() {
  const { user, updateProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(user?.avatar);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [verification, setVerification] = useState<VerificationRequest | null>(null);
  const [requestingVerification, setRequestingVerification] = useState(false);
  const [verificationError, setVerificationError] = useState('');
  const [verificationMessage, setVerificationMessage] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? '',
      phone: user?.phone ?? '',
      city: user?.city ?? '',
      about: user?.about ?? '',
      accountType: user?.accountType ?? 'person',
      organizationName: user?.organization?.organizationName ?? '',
      legalName: user?.organization?.legalName ?? '',
      documentCnpj: user?.organization?.documentCnpj ?? '',
      websiteUrl: user?.organization?.websiteUrl ?? '',
      instagramHandle: user?.organization?.instagramHandle ?? '',
      publicEmail: user?.organization?.publicEmail ?? '',
      publicPhone: user?.organization?.publicPhone ?? '',
      serviceRegion: user?.organization?.serviceRegion ?? '',
    },
  });

  const accountType = watch('accountType');

  useEffect(() => {
    if (!user) return;
    reset({
      name: user.name ?? '',
      phone: user.phone ?? '',
      city: user.city ?? '',
      about: user.about ?? '',
      accountType: user.accountType ?? 'person',
      organizationName: user.organization?.organizationName ?? '',
      legalName: user.organization?.legalName ?? '',
      documentCnpj: user.organization?.documentCnpj ?? '',
      websiteUrl: user.organization?.websiteUrl ?? '',
      instagramHandle: user.organization?.instagramHandle ?? '',
      publicEmail: user.organization?.publicEmail ?? '',
      publicPhone: user.organization?.publicPhone ?? '',
      serviceRegion: user.organization?.serviceRegion ?? '',
    });
    if (!avatarFile) {
      setAvatarPreview(user.avatar);
    }
  }, [user, reset, avatarFile]);

  useEffect(() => {
    if (!user || user.accountType !== 'organization') {
      setVerification(null);
      return;
    }
    authService
      .getLatestVerificationRequest(user.id)
      .then(setVerification)
      .catch(() => setVerification(null));
  }, [user]);

  function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  async function onSubmit(data: ProfileFormData) {
    if (!user) return;
    setSaved(false);
    setSaveError('');
    setSaving(true);

    try {
      let avatarUrl = user.avatar;

      if (avatarFile) {
        avatarUrl = await authService.uploadAvatar(user.id, avatarFile);
      }

      await updateProfile({
        name: data.name,
        phone: data.phone,
        city: data.city,
        about: data.about,
        avatar: avatarUrl,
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

      setAvatarFile(null);
      setAvatarPreview(avatarUrl);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Erro ao atualizar perfil.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRequestVerification() {
    if (!user) return;
    setVerificationError('');
    setVerificationMessage('');
    setRequestingVerification(true);
    try {
      const req = await authService.requestOrganizationVerification(user.id);
      setVerification(req);
      setVerificationMessage('Solicitação de verificação enviada para análise.');
    } catch (err) {
      setVerificationError(
        err instanceof Error ? err.message : 'Não foi possível enviar a solicitação.',
      );
    } finally {
      setRequestingVerification(false);
    }
  }
  return (
    <Layout showUser>
      <section className="flex w-full max-w-lg flex-col items-center gap-6 py-4">
        <h1 className="text-center text-base font-normal text-primary md:text-lg">
          Esse é o perfil que aparece para responsáveis ou ONGs que recebem sua mensagem.
        </h1>

        <form onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-col items-center gap-4 rounded-lg bg-gray-light p-6 md:p-8">
          <h2 className="text-lg font-semibold text-gray-dark">Perfil</h2>

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-white text-gray-medium shadow-sm cursor-pointer"
              aria-label="Alterar foto de perfil"
            >
              {avatarPreview ? (
                <img src={avatarPreview} alt="Foto de perfil" className="h-full w-full object-cover" />
              ) : (
                <User size={40} />
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs text-coral hover:underline cursor-pointer"
            >
              Clique na foto para editar
            </button>
          </div>

          <Input
            id="profileName"
            label="Nome"
            labelColor="primary"
            placeholder="Joana Magalhães"
            className="bg-white"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            id="profilePhone"
            type="tel"
            label="Telefone"
            labelColor="primary"
            placeholder="55 11 xxxxxxxxx"
            className="bg-white"
            {...register('phone')}
          />
          <Input
            id="profileCity"
            label="Cidade"
            labelColor="primary"
            placeholder="São Paulo"
            className="bg-white"
            {...register('city')}
          />

          <div className="flex w-full flex-col gap-1.5">
            <label htmlFor="about" className="text-sm font-semibold text-primary md:text-base">
              Sobre
            </label>
            <textarea
              id="about"
              rows={4}
              placeholder="Conte um pouco sobre você..."
              className="w-full resize-none rounded-md bg-white px-4 py-3 text-sm text-gray-dark shadow-sm outline-none placeholder:text-gray-medium focus:ring-2 focus:ring-primary/40"
              {...register('about')}
            />
          </div>

          <div className="flex w-full flex-col gap-1.5">
            <label htmlFor="accountType" className="text-sm font-semibold text-primary md:text-base">
              Tipo de perfil
            </label>
            <select
              id="accountType"
              className="w-full rounded-md bg-white px-4 py-3 text-sm text-gray-dark shadow-sm outline-none focus:ring-2 focus:ring-primary/40"
              {...register('accountType')}
            >
              <option value="person">Pessoa</option>
              <option value="independent_protector">Protetor independente</option>
              <option value="organization">ONG ou organização de proteção animal</option>
            </select>
          </div>

          {accountType === 'organization' && (
            <div className="flex w-full flex-col gap-3 rounded-md border border-gray-medium/20 bg-white/60 p-4">
              <p className="text-sm font-semibold text-primary">Dados institucionais da organização</p>

              <Input
                id="organizationName"
                label="Nome público da organização"
                labelColor="primary"
                placeholder="Ex.: Amigos de Patas"
                className="bg-white"
                error={errors.organizationName?.message}
                {...register('organizationName')}
              />
              <Input
                id="legalName"
                label="Razão social / Nome legal"
                labelColor="primary"
                placeholder="Ex.: Associação Amigos de Patas"
                className="bg-white"
                error={errors.legalName?.message}
                {...register('legalName')}
              />
              <Input
                id="documentCnpj"
                label="CNPJ"
                labelColor="primary"
                placeholder="00.000.000/0000-00"
                className="bg-white"
                error={errors.documentCnpj?.message}
                {...register('documentCnpj')}
              />
              <Input
                id="publicEmail"
                type="email"
                label="E-mail público (opcional)"
                labelColor="primary"
                placeholder="contato@organizacao.org"
                className="bg-white"
                error={errors.publicEmail?.message}
                {...register('publicEmail')}
              />
              <Input
                id="publicPhone"
                type="tel"
                label="Telefone público (opcional)"
                labelColor="primary"
                placeholder="(77) 99999-9999"
                className="bg-white"
                {...register('publicPhone')}
              />
              <Input
                id="serviceRegion"
                label="Região de atuação (opcional)"
                labelColor="primary"
                placeholder="Ex.: Vitória da Conquista e região"
                className="bg-white"
                {...register('serviceRegion')}
              />
              <Input
                id="websiteUrl"
                label="Site (opcional)"
                labelColor="primary"
                placeholder="https://..."
                className="bg-white"
                {...register('websiteUrl')}
              />
              <Input
                id="instagramHandle"
                label="Instagram (opcional)"
                labelColor="primary"
                placeholder="@suaorganizacao"
                className="bg-white"
                {...register('instagramHandle')}
              />

              {user?.accountType === 'organization' && (
                <div className="mt-2 flex flex-col gap-2 rounded-md bg-white p-3 text-xs text-gray-dark">
                  <p className="font-semibold text-primary">Status de verificação</p>
                  {verification ? (
                    <p>
                      Situação atual:{' '}
                      <strong>
                        {verification.status === 'pending' && 'Em análise'}
                        {verification.status === 'approved' && 'Verificada'}
                        {verification.status === 'rejected' && 'Rejeitada'}
                        {verification.status === 'superseded' && 'Desatualizada (dados legais alterados)'}
                      </strong>
                      {verification.rejectionReason ? ` — Motivo: ${verification.rejectionReason}` : ''}
                    </p>
                  ) : (
                    <p>Nenhuma solicitação enviada ainda.</p>
                  )}

                  {verificationError && <p className="text-coral">{verificationError}</p>}
                  {verificationMessage && <p className="text-secondary">{verificationMessage}</p>}

                  {verification?.status !== 'pending' && (
                    <Button
                      type="button"
                      onClick={handleRequestVerification}
                      disabled={requestingVerification}
                      className="mt-1 self-start"
                    >
                      {requestingVerification ? 'Enviando...' : 'Solicitar verificação'}
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}

          {saveError && <p className="text-sm text-coral">{saveError}</p>}
          {saved && <p className="text-sm font-medium text-secondary">Perfil atualizado com sucesso!</p>}

          <Button type="submit" disabled={saving} className="mt-2">
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </form>
      </section>
    </Layout>
  );
}