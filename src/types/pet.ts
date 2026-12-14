export type PetAgeUnit = 'days' | 'months' | 'years';
export type PetStatus = 'available' | 'pending' | 'adopted' | 'archived';

export interface Pet {
  id: string;
  ownerId?: string;
  name: string;
  age: string;
  size: string;
  temperament: string;
  description?: string;
  location: string;
  image?: string;
  status?: PetStatus;
  accentColor?: 'coral' | 'secondary' | 'primary';
}
