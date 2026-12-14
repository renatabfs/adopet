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

export function Profile() {
  const { user, updateProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | undefined>(user?.avatar);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? '',
      phone: user?.phone ?? '',
      city: user?.city ?? '',
      about: user?.about ?? '',
    },
  });

  useEffect(() => {
    if (!user) return;
    reset({
      name: user.name ?? '',
      phone: user.phone ?? '',
      city: user.city ?? '',
      about: user.about ?? '',
    });
    if (!avatarFile) {
      setAvatarPreview(user.avatar);
    }
  }, [user, reset, avatarFile]);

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
        ...data,
        avatar: avatarUrl,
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