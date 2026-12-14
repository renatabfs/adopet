import { supabase } from './supabase';
import type { Pet, PetAgeUnit, PetStatus } from '../types/pet';

interface PetRow {
  id: string;
  owner_id: string;
  name: string;
  age_value: number;
  age_unit: PetAgeUnit;
  size: string;
  temperament: string;
  description: string | null;
  city: string;
  state: string;
  image_path: string | null;
  status: PetStatus;
}

function formatPetAge(value: number, unit: PetAgeUnit): string {
  if (unit === 'days') {
    return `${value} ${value === 1 ? 'dia' : 'dias'}`;
  }
  if (unit === 'months') {
    return `${value} ${value === 1 ? 'mês' : 'meses'}`;
  }
  return `${value} ${value === 1 ? 'ano' : 'anos'}`;
}

function resolvePetImage(imagePath: string | null): string | undefined {
  if (!imagePath) return undefined;
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  const { data } = supabase.storage.from('pets').getPublicUrl(imagePath);
  return data.publicUrl;
}

function mapPetRow(row: PetRow): Pet {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    age: formatPetAge(row.age_value, row.age_unit),
    size: row.size,
    temperament: row.temperament,
    description: row.description ?? undefined,
    location: `${row.city} (${row.state.trim()})`,
    image: resolvePetImage(row.image_path),
    status: row.status,
  };
}

export const petService = {
  async listAvailablePets(): Promise<Pet[]> {
    const { data, error } = await supabase
      .from('pets')
      .select('id, owner_id, name, age_value, age_unit, size, temperament, description, city, state, image_path, status')
      .eq('status', 'available')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error('Não foi possível carregar os pets disponíveis.');
    }

    return (data as PetRow[]).map(mapPetRow);
  },
};