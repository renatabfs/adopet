export type PetAgeUnit = 'days' | 'months' | 'years';
export type PetStatus = 'available' | 'pending' | 'adopted' | 'archived';

export interface PetPhoto {
  id: string;
  petId: string;
  imagePath: string;
  url: string;
  isCover: boolean;
  position: number;
}

export interface Pet {
  id: string;
  ownerId?: string;
  name: string;
  age: string;
  ageValue?: number;
  ageUnit?: PetAgeUnit;
  size: string;
  temperament: string;
  description?: string;
  city?: string;
  state?: string;
  location: string;
  image?: string;
  imagePath?: string;
  photos?: PetPhoto[];
  photoCount?: number;
  status?: PetStatus;
  ownerName?: string;
  ownerCity?: string;
  ownerAvatar?: string;
  accentColor?: 'coral' | 'secondary' | 'primary';
}

export interface SavePetPayload {
  name: string;
  ageValue: number;
  ageUnit: PetAgeUnit;
  size: string;
  temperament: string;
  description?: string;
  city: string;
  state: string;
  imagePath?: string;
  status?: PetStatus;
}
