import { supabase } from './supabase';
import type { Pet, PetAgeUnit, PetPhoto, PetStatus } from '../types/pet';

interface FavoritePetPhotoRow {
  id: string;
  pet_id: string;
  image_path: string;
  is_cover: boolean;
  position: number;
}

interface FavoritePetRow {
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
  pet_photos?: FavoritePetPhotoRow[] | null;
}

interface FavoriteJoinRow {
  pet_id: string;
  created_at: string;
  pets: FavoritePetRow | FavoritePetRow[] | null;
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

function mapPetPhotos(rows?: FavoritePetPhotoRow[] | null): PetPhoto[] {
  if (!rows || rows.length === 0) return [];
  return [...rows]
    .sort((a, b) => {
      if (a.is_cover !== b.is_cover) return a.is_cover ? -1 : 1;
      return a.position - b.position;
    })
    .map((photo) => ({
      id: photo.id,
      petId: photo.pet_id,
      imagePath: photo.image_path,
      url: resolvePetImage(photo.image_path) ?? '',
      isCover: photo.is_cover,
      position: photo.position,
    }));
}

function mapFavoritePet(row: FavoritePetRow): Pet {
  const cleanState = row.state.trim().toUpperCase();
  const photos = mapPetPhotos(row.pet_photos);
  const coverPhoto = photos.find((p) => p.isCover) ?? photos[0];

  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    age: formatPetAge(row.age_value, row.age_unit),
    ageValue: row.age_value,
    ageUnit: row.age_unit,
    size: row.size,
    temperament: row.temperament,
    description: row.description ?? undefined,
    city: row.city,
    state: cleanState,
    location: `${row.city} (${cleanState})`,
    image: coverPhoto?.url ?? resolvePetImage(row.image_path),
    imagePath: coverPhoto?.imagePath ?? row.image_path ?? undefined,
    photos,
    photoCount: photos.length > 0 ? photos.length : row.image_path ? 1 : 0,
    status: row.status,
  };
}

export const favoriteService = {
  async listFavoriteIds(userId: string): Promise<string[]> {
    const { data, error } = await supabase
      .from('favorites')
      .select('pet_id')
      .eq('user_id', userId);

    if (error) {
      throw new Error('Não foi possível carregar seus favoritos.');
    }

    return (data ?? []).map((row) => row.pet_id as string);
  },

  async addFavorite(userId: string, petId: string): Promise<void> {
    const { error } = await supabase
      .from('favorites')
      .upsert(
        { user_id: userId, pet_id: petId },
        { onConflict: 'user_id,pet_id', ignoreDuplicates: true },
      );

    if (error) {
      if (error.code === '42501') {
        throw new Error('Este pet não está disponível para ser favoritado.');
      }
      throw new Error('Não foi possível adicionar o pet aos favoritos.');
    }
  },

  async removeFavorite(userId: string, petId: string): Promise<void> {
    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('user_id', userId)
      .eq('pet_id', petId);

    if (error) {
      throw new Error('Não foi possível remover o pet dos favoritos.');
    }
  },

  async listFavoritePets(userId: string): Promise<Pet[]> {
    const { data, error } = await supabase
      .from('favorites')
      .select(
        `
        pet_id,
        created_at,
        pets:pet_id (
          id,
          owner_id,
          name,
          age_value,
          age_unit,
          size,
          temperament,
          description,
          city,
          state,
          image_path,
          status,
          pet_photos ( id, pet_id, image_path, is_cover, position )
        )
      `,
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error('Não foi possível carregar seus pets favoritos.');
    }

    const rows = (data ?? []) as unknown as FavoriteJoinRow[];
    const pets: Pet[] = [];

    for (const row of rows) {
      const petData = Array.isArray(row.pets) ? row.pets[0] : row.pets;
      if (petData) {
        pets.push(mapFavoritePet(petData));
      }
    }

    return pets;
  },
};
