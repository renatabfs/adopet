import { supabase } from './supabase';
import type {
  LoginPayload,
  OrganizationProfile,
  RegisterPayload,
  RegisterResult,
  UpdateProfilePayload,
  User,
  VerificationRequest,
} from '../types/auth';

async function fetchOrganizationProfile(userId: string): Promise<OrganizationProfile | undefined> {
  const { data, error } = await supabase
    .from('organization_profiles')
    .select(
      'organization_name, legal_name, document_cnpj, website_url, instagram_handle, public_email, public_phone, service_region, legal_data_version',
    )
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return undefined;

  return {
    organizationName: data.organization_name,
    legalName: data.legal_name ?? undefined,
    documentCnpj: data.document_cnpj ?? undefined,
    websiteUrl: data.website_url ?? undefined,
    instagramHandle: data.instagram_handle ?? undefined,
    publicEmail: data.public_email ?? undefined,
    publicPhone: data.public_phone ?? undefined,
    serviceRegion: data.service_region ?? undefined,
    legalDataVersion: data.legal_data_version,
  };
}

async function upsertOrganizationProfile(userId: string, org: OrganizationProfile): Promise<void> {
  const { error } = await supabase.from('organization_profiles').upsert(
    {
      user_id: userId,
      organization_name: org.organizationName.trim(),
      legal_name: org.legalName?.trim() || null,
      document_cnpj: org.documentCnpj?.trim() || null,
      website_url: org.websiteUrl?.trim() || null,
      instagram_handle: org.instagramHandle?.trim() || null,
      public_email: org.publicEmail?.trim() || null,
      public_phone: org.publicPhone?.trim() || null,
      service_region: org.serviceRegion?.trim() || null,
    },
    { onConflict: 'user_id' },
  );

  if (error) {
    throw new Error(error.message || 'Erro ao salvar os dados institucionais da organização.');
  }
}

async function fetchProfile(userId: string, email: string): Promise<User> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, phone, city, about, avatar_path, account_type, is_adopter, is_protector')
    .eq('id', userId)
    .single();

  if (error || !data) {
    throw new Error('Não foi possível carregar os dados do perfil.');
  }

  const organization =
    data.account_type === 'organization'
      ? await fetchOrganizationProfile(userId)
      : undefined;

  return {
    id: data.id,
    email,
    name: data.name,
    phone: data.phone ?? undefined,
    city: data.city ?? undefined,
    about: data.about ?? undefined,
    avatar: data.avatar_path ?? undefined,
    accountType: data.account_type,
    isAdopter: data.is_adopter,
    isProtector: data.is_protector,
    organization,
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

  async register(payload: RegisterPayload): Promise<RegisterResult> {
    const { data, error } = await supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: { name: payload.name, account_type: payload.accountType, },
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

    if (!data.session) {
      return { user: null, needsEmailConfirmation: true };
    }

    if (payload.accountType === 'organization' && payload.organization) {
      await upsertOrganizationProfile(data.user.id, payload.organization);
    }

    const user = await fetchProfile(data.user.id, data.user.email ?? payload.email);
    return { user, needsEmailConfirmation: false };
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

    const { avatar, accountType, organization, ...rest } = payload;
    const dbPayload = {
      ...rest,
      account_type: accountType,
      ...(avatar !== undefined ? { avatar_path: avatar } : {}),
    };

    const { error } = await supabase
      .from('profiles')
      .update(dbPayload)
      .eq('id', userId);

    if (error) {
      throw new Error('Erro ao atualizar perfil.');
    }

    if (accountType === 'organization' && organization) {
      await upsertOrganizationProfile(userId, organization);
    }

    return fetchProfile(userId, user.email ?? '');
  },

  async getLatestVerificationRequest(userId: string): Promise<VerificationRequest | null> {
    const { data, error } = await supabase
      .from('organization_verification_requests')
      .select('id, legal_data_version, status, rejection_reason, created_at, reviewed_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;

    return {
      id: data.id,
      legalDataVersion: data.legal_data_version,
      status: data.status,
      rejectionReason: data.rejection_reason ?? undefined,
      createdAt: data.created_at,
      reviewedAt: data.reviewed_at ?? undefined,
    };
  },

  async requestOrganizationVerification(userId: string, notes?: string): Promise<VerificationRequest> {
    const { data, error } = await supabase
      .from('organization_verification_requests')
      .insert({
        user_id: userId,
        submitted_notes: notes?.trim() || null,
      })
      .select('id, legal_data_version, status, rejection_reason, created_at, reviewed_at')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Não foi possível enviar a solicitação de verificação.');
    }

    return {
      id: data.id,
      legalDataVersion: data.legal_data_version,
      status: data.status,
      rejectionReason: data.rejection_reason ?? undefined,
      createdAt: data.created_at,
      reviewedAt: data.reviewed_at ?? undefined,
    };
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

  async checkIsAdmin(userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('role', 'admin')
        .maybeSingle();

      if (error || !data) {
        return false;
      }

      return data.role === 'admin';
    } catch {
      return false;
    }
  },

  async logout(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error('Erro ao sair da conta.');
    }
  },
};
