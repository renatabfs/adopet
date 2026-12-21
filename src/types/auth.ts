export type AccountType = 'person' | 'independent_protector' | 'organization';

export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'superseded';

export interface OrganizationProfile {
  organizationName: string;
  legalName?: string;
  documentCnpj?: string;
  websiteUrl?: string;
  instagramHandle?: string;
  publicEmail?: string;
  publicPhone?: string;
  serviceRegion?: string;
  legalDataVersion?: number;
}

export interface VerificationRequest {
  id: string;
  legalDataVersion: number;
  status: VerificationStatus;
  rejectionReason?: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface PublicProfileDetail {
  id: string;
  name: string;
  city?: string;
  about?: string;
  avatarPath?: string;
  accountType: AccountType;
  createdAt: string;
  organizationName?: string;
  websiteUrl?: string;
  instagramHandle?: string;
  publicEmail?: string;
  publicPhone?: string;
  serviceRegion?: string;
  isVerified: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  city?: string;
  about?: string;
  avatar?: string;
  accountType: AccountType;
  isAdopter?: boolean;
  isProtector?: boolean;
  organization?: OrganizationProfile;
}

export interface StoredUser extends User {
  passwordHash: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  accountType: AccountType;
  organization?: OrganizationProfile;
}

export interface RegisterResult {
  user: User | null;
  needsEmailConfirmation: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  name: string;
  phone?: string;
  city?: string;
  about?: string;
  avatar?: string;
  accountType: AccountType;
  organization?: OrganizationProfile;
}