import { supabase } from './supabase';

export interface PendingVerificationItem {
  id: string;
  userId: string;
  legalDataVersion: number;
  status: string;
  submittedNotes?: string;
  createdAt: string;
  profileName: string;
  profileCity?: string;
  organizationName: string;
  legalName?: string;
  documentCnpj?: string;
  publicEmail?: string;
  publicPhone?: string;
  serviceRegion?: string;
  websiteUrl?: string;
  instagramHandle?: string;
}

interface VerificationRequestRow {
  id: string;
  user_id: string;
  legal_data_version: number;
  status: string;
  submitted_notes: string | null;
  created_at: string;
}

interface ProfileRow {
  id: string;
  name: string;
  city: string | null;
}

interface OrganizationRow {
  user_id: string;
  organization_name: string;
  legal_name: string | null;
  document_cnpj: string | null;
  public_email: string | null;
  public_phone: string | null;
  service_region: string | null;
  website_url: string | null;
  instagram_handle: string | null;
}

export const adminVerificationService = {
  async listPendingRequests(): Promise<PendingVerificationItem[]> {
    const { data: requests, error: reqError } = await supabase
      .from('organization_verification_requests')
      .select('id, user_id, legal_data_version, status, submitted_notes, created_at')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });

    if (reqError) {
      throw new Error(reqError.message || 'Não foi possível carregar as solicitações pendentes.');
    }

    const rows = (requests ?? []) as VerificationRequestRow[];
    if (rows.length === 0) {
      return [];
    }

    const userIds = Array.from(new Set(rows.map((r) => r.user_id)));

    const [{ data: profilesData }, { data: orgsData }] = await Promise.all([
      supabase.from('profiles').select('id, name, city').in('id', userIds),
      supabase
        .from('organization_profiles')
        .select(
          'user_id, organization_name, legal_name, document_cnpj, public_email, public_phone, service_region, website_url, instagram_handle',
        )
        .in('user_id', userIds),
    ]);

    const profilesMap = new Map<string, ProfileRow>(
      ((profilesData ?? []) as ProfileRow[]).map((p) => [p.id, p]),
    );
    const orgsMap = new Map<string, OrganizationRow>(
      ((orgsData ?? []) as OrganizationRow[]).map((o) => [o.user_id, o]),
    );

    return rows.map((row) => {
      const profile = profilesMap.get(row.user_id);
      const org = orgsMap.get(row.user_id);

      return {
        id: row.id,
        userId: row.user_id,
        legalDataVersion: row.legal_data_version,
        status: row.status,
        submittedNotes: row.submitted_notes ?? undefined,
        createdAt: row.created_at,
        profileName: profile?.name ?? 'Responsável',
        profileCity: profile?.city ?? undefined,
        organizationName: org?.organization_name ?? profile?.name ?? 'Organização',
        legalName: org?.legal_name ?? undefined,
        documentCnpj: org?.document_cnpj ?? undefined,
        publicEmail: org?.public_email ?? undefined,
        publicPhone: org?.public_phone ?? undefined,
        serviceRegion: org?.service_region ?? undefined,
        websiteUrl: org?.website_url ?? undefined,
        instagramHandle: org?.instagram_handle ?? undefined,
      };
    });
  },

  async approveRequest(targetRequestId: string): Promise<void> {
    const { error } = await supabase.rpc('review_organization_verification', {
      target_request_id: targetRequestId,
      decision: 'approved',
      reason: null,
    });

    if (error) {
      throw new Error(error.message || 'Erro ao aprovar solicitação.');
    }
  },

  async rejectRequest(targetRequestId: string, reason: string): Promise<void> {
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      throw new Error('Informe o motivo da rejeição.');
    }

    const { error } = await supabase.rpc('review_organization_verification', {
      target_request_id: targetRequestId,
      decision: 'rejected',
      reason: trimmedReason,
    });

    if (error) {
      throw new Error(error.message || 'Erro ao rejeitar solicitação.');
    }
  },
};
