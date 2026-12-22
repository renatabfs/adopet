import { supabase } from './supabase';
import type { PublicProfileDetail } from '../types/auth';

export async function getPublicProfileDetail(
  userId: string,
): Promise<PublicProfileDetail | null> {
  const { data, error } = await supabase.rpc('get_public_profile_detail', {
    target_user_id: userId,
  });

  if (error || !data || data.length === 0) {
    return null;
  }

  const row = data[0];

  return {
    id: row.id,
    name: row.name,
    city: row.city ?? undefined,
    about: row.about ?? undefined,
    avatarPath: row.avatar_path ?? undefined,
    accountType: row.account_type,
    createdAt: row.created_at,
    organizationName: row.organization_name ?? undefined,
    websiteUrl: row.website_url ?? undefined,
    instagramHandle: row.instagram_handle ?? undefined,
    publicEmail: row.public_email ?? undefined,
    publicPhone: row.public_phone ?? undefined,
    serviceRegion: row.service_region ?? undefined,
    isVerified: Boolean(row.is_verified),
  };
}
