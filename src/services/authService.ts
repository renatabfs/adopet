import { supabase } from './supabase';
import type {
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
  User,
} from '../types/auth';

async function fetchProfile(userId: string, email: string): Promise<User> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, phone, city, about, avatar_path')
    .eq('id', userId)
    .single();

  if (error || !data) {
    throw new Error('Não foi possível carregar os dados do perfil.');
  }

  return {
    id: data.id,
    email,
    name: data.name,
    phone: data.phone ?? undefined,
    city: data.city ?? undefined,
    about: data.about ?? undefined,
    avatar: data.avatar_path ?? undefined,
  };
}

export const authService = {
  async getSession(): Promise<User | null> {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error || !session?.user) {
      return null;
    }

    return fetchProfile(session.user.id, session.user.email ?? '');
  },

  async register(payload: RegisterPayload): Promise<User> {
    const { data, error } = await supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: { name: payload.name },
      },
    });

    if (error) {
      if (error.message.includes('already registered')) {
        throw new Error('Já existe uma conta cadastrada com este e-mail.');
      }
      throw new Error(error.message || 'Erro ao criar conta.');
    }

    if (!data.user) {
      throw new Error('Não foi possível concluir o cadastro.');
    }

    return fetchProfile(data.user.id, data.user.email ?? payload.email);
  },

  async login(payload: LoginPayload): Promise<User> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: payload.email,
      password: payload.password,
    });

    if (error) {
      if (error.message.includes('Invalid login credentials')) {
        throw new Error('E-mail ou senha inválidos.');
      }
      throw new Error(error.message || 'Erro ao fazer login.');
    }

    if (!data.user) {
      throw new Error('Usuário não encontrado.');
    }

    return fetchProfile(data.user.id, data.user.email ?? payload.email);
  },

  async updateProfile(userId: string, payload: UpdateProfilePayload): Promise<User> {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new Error('Sessão expirada. Faça login novamente.');
    }

    const { avatar, ...rest } = payload;
    const dbPayload = {
      ...rest,
      ...(avatar !== undefined ? { avatar_path: avatar } : {}),
    };

    const { error } = await supabase
      .from('profiles')
      .update(dbPayload)
      .eq('id', userId);

    if (error) {
      throw new Error('Erro ao atualizar perfil.');
    }

    return fetchProfile(userId, user.email ?? '');
  },

  async uploadAvatar(userId: string, file: File): Promise<string> {
    const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filePath = `${userId}/avatar.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      throw new Error('Erro ao enviar a foto de perfil.');
    }

    const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
    return `${data.publicUrl}?t=${Date.now()}`;
  },

  async logout(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error('Erro ao sair da conta.');
    }
  },
};
