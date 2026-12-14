import { supabase } from './supabase';
import type { Pet, PetAgeUnit, PetStatus, SavePetPayload } from '../types/pet';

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

const PET_COLUMNS =
    'id, owner_id, name, age_value, age_unit, size, temperament, description, city, state, image_path, status';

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
    const cleanState = row.state.trim().toUpperCase();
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
        image: resolvePetImage(row.image_path),
        imagePath: row.image_path ?? undefined,
        status: row.status,
    };
}

export const petService = {
    async listAvailablePets(): Promise<Pet[]> {
        const { data, error } = await supabase
            .from('pets')
            .select(PET_COLUMNS)
            .eq('status', 'available')
            .order('created_at', { ascending: false });

        if (error) {
            throw new Error('Não foi possível carregar os pets disponíveis.');
        }

        return (data as PetRow[]).map(mapPetRow);
    },
    async listMyPets(ownerId: string): Promise<Pet[]> {
        const { data, error } = await supabase
            .from('pets')
            .select(PET_COLUMNS)
            .eq('owner_id', ownerId)
            .order('created_at', { ascending: false });

        if (error) {
            throw new Error('Não foi possível carregar seus pets cadastrados.');
        }

        return (data as PetRow[]).map(mapPetRow);
    },

    async getPetById(petId: string): Promise<Pet> {
        const { data, error } = await supabase
            .from('pets')
            .select(`${PET_COLUMNS}, profiles:owner_id ( name, city, avatar_path )`,)
            .eq('id', petId)
            .single();

        if (error || !data) {
            throw new Error('Pet não encontrado.');
        }

        interface OwnerProfileRow {
            name: string;
            city: string | null;
            avatar_path: string | null;
          }
      
          const row = data as unknown as PetRow & {
            profiles?: OwnerProfileRow | OwnerProfileRow[] | null;
          };
      
          const ownerProfile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
          const mapped = mapPetRow(row);
      
          return {
            ...mapped,
            ownerName: ownerProfile?.name ?? 'Responsável pelo pet',
            ownerCity: ownerProfile?.city ?? undefined,
            ownerAvatar: ownerProfile?.avatar_path ?? undefined,
          };
    },

    async uploadPetImage(ownerId: string, file: File): Promise<string> {
        const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
        const filePath = `${ownerId}/${crypto.randomUUID()}.${fileExt}`;

        const { error } = await supabase.storage
            .from('pets')
            .upload(filePath, file, { upsert: true });

        if (error) {
            throw new Error('Erro ao enviar a foto do pet.');
        }

        return filePath;
    },

    async createPet(ownerId: string, payload: SavePetPayload): Promise<Pet> {
        const { data, error } = await supabase
            .from('pets')
            .insert({
                owner_id: ownerId,
                name: payload.name,
                age_value: payload.ageValue,
                age_unit: payload.ageUnit,
                size: payload.size,
                temperament: payload.temperament,
                description: payload.description || null,
                city: payload.city,
                state: payload.state.toUpperCase(),
                image_path: payload.imagePath || null,
                status: payload.status ?? 'available',
            })
            .select(PET_COLUMNS)
            .single();

        if (error || !data) {
            throw new Error('Erro ao cadastrar o pet.');
        }

        return mapPetRow(data as PetRow);
    },

    async updatePet(petId: string, payload: SavePetPayload): Promise<Pet> {
        const { data, error } = await supabase
            .from('pets')
            .update({
                name: payload.name,
                age_value: payload.ageValue,
                age_unit: payload.ageUnit,
                size: payload.size,
                temperament: payload.temperament,
                description: payload.description || null,
                city: payload.city,
                state: payload.state.toUpperCase(),
                ...(payload.imagePath !== undefined ? { image_path: payload.imagePath } : {}),
                ...(payload.status ? { status: payload.status } : {}),
            })
            .eq('id', petId)
            .select(PET_COLUMNS)
            .single();

        if (error || !data) {
            throw new Error('Erro ao atualizar os dados do pet.');
        }

        return mapPetRow(data as PetRow);
    },

    async updatePetStatus(petId: string, status: PetStatus): Promise<void> {
        const { error } = await supabase
            .from('pets')
            .update({ status })
            .eq('id', petId);

        if (error) {
            throw new Error('Erro ao atualizar o status do pet.');
        }
    },
};

