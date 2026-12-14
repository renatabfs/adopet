import { supabase } from './supabase';
import type { Pet, PetAgeUnit, PetPhoto, PetStatus, SavePetPayload } from '../types/pet';

interface PetPhotoRow {
    id: string;
    pet_id: string;
    image_path: string;
    is_cover: boolean;
    position: number;
}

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
    pet_photos?: PetPhotoRow[] | null;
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

function mapPetPhotos(rows?: PetPhotoRow[] | null): PetPhoto[] {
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

function mapPetRow(row: PetRow): Pet {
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

export const petService = {
    async listAvailablePets(): Promise<Pet[]> {
        const { data, error } = await supabase
            .from('pets')
            .select(`${PET_COLUMNS}, pet_photos ( id, pet_id, image_path, is_cover, position )`)
            .eq('status', 'available')
            .order('created_at', { ascending: false });

        if (error) {
            throw new Error('Não foi possível carregar os pets disponíveis.');
        }

        return (data as unknown as PetRow[]).map(mapPetRow);
    },
    async listMyPets(ownerId: string): Promise<Pet[]> {
        const { data, error } = await supabase
            .from('pets')
            .select(`${PET_COLUMNS}, pet_photos ( id, pet_id, image_path, is_cover, position )`)
            .eq('owner_id', ownerId)
            .order('created_at', { ascending: false });

        if (error) {
            throw new Error('Não foi possível carregar seus pets cadastrados.');
        }

        return (data as unknown as PetRow[]).map(mapPetRow);
    },

    async getPetById(petId: string): Promise<Pet> {
        const { data, error } = await supabase
            .from('pets')
            .select(`${PET_COLUMNS}, profiles:owner_id ( name, city, avatar_path ), pet_photos ( id, pet_id, image_path, is_cover, position )`)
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

    async addPetPhotos(
        petId: string,
        ownerId: string,
        items: { file: File; isCover: boolean; position: number }[],
    ): Promise<void> {
        if (items.length === 0) return;

        const uploaded: { imagePath: string; isCover: boolean; position: number }[] = [];
        try {
            for (const item of items) {
                const imagePath = await this.uploadPetImage(ownerId, item.file);
                uploaded.push({
                    imagePath,
                    isCover: item.isCover,
                    position: item.position,
                });
            }

            if (uploaded.some((u) => u.isCover)) {
                const { error: resetError } = await supabase
                    .from('pet_photos')
                    .update({ is_cover: false })
                    .eq('pet_id', petId)
                    .eq('is_cover', true);

                if (resetError) {
                    throw new Error('Erro ao atualizar a foto principal anterior.');
                }
            }

            const { error: insertError } = await supabase.from('pet_photos').insert(
                uploaded.map((u) => ({
                    pet_id: petId,
                    image_path: u.imagePath,
                    is_cover: u.isCover,
                    position: u.position,
                })),
            );

            if (insertError) {
                throw new Error('Erro ao salvar as fotos do pet.');
            }
        } catch (err) {
            if (uploaded.length > 0) {
                const pathsToRollback = uploaded.map((u) => u.imagePath);
                await supabase.storage.from('pets').remove(pathsToRollback);
            }
            throw err instanceof Error ? err : new Error('Erro ao processar as fotos do pet.');
        }
    },

    async setCoverPhoto(petId: string, photoId: string): Promise<void> {
        const { error: resetError } = await supabase
            .from('pet_photos')
            .update({ is_cover: false })
            .eq('pet_id', petId)
            .eq('is_cover', true);

        if (resetError) {
            throw new Error('Erro ao atualizar a foto principal.');
        }

        const { error } = await supabase
            .from('pet_photos')
            .update({ is_cover: true })
            .eq('id', photoId)
            .eq('pet_id', petId);

        if (error) {
            throw new Error('Erro ao definir a foto principal.');
        }
    },

    async updatePhotosOrder(photos: { id: string; position: number }[]): Promise<void> {
        for (const photo of photos) {
            const { error } = await supabase
                .from('pet_photos')
                .update({ position: photo.position })
                .eq('id', photo.id);

            if (error) {
                throw new Error('Erro ao reordenar as fotos.');
            }
        }
    },

    async removePetPhoto(photo: PetPhoto): Promise<void> {
        if (!photo.imagePath.startsWith('http://') && !photo.imagePath.startsWith('https://')) {
            const { error: storageError } = await supabase.storage
                .from('pets')
                .remove([photo.imagePath]);

            if (storageError) {
                throw new Error('Não foi possível excluir o arquivo da foto no armazenamento.');
            }
        }

        const { error: deleteError } = await supabase
            .from('pet_photos')
            .delete()
            .eq('id', photo.id);

        if (deleteError) {
            throw new Error('Erro ao remover o registro da foto.');
        }

        if (photo.isCover) {
            const { data: remaining, error: remainingError } = await supabase
                .from('pet_photos')
                .select('id')
                .eq('pet_id', photo.petId)
                .order('position', { ascending: true })
                .limit(1);

            if (remainingError) {
                throw new Error('Erro ao verificar fotos restantes para capa.');
            }

            if (remaining && remaining.length > 0) {
                const { error: promoteError } = await supabase
                    .from('pet_photos')
                    .update({ is_cover: true })
                    .eq('id', remaining[0].id);

                if (promoteError) {
                    throw new Error('Erro ao promover nova foto principal.');
                }
            } else {
                const { error: clearCoverError } = await supabase
                    .from('pets')
                    .update({ image_path: null })
                    .eq('id', photo.petId);

                if (clearCoverError) {
                    throw new Error('Erro ao limpar a foto principal do pet.');
                }
            }
        }
    },

    async clearLegacyImagePath(petId: string): Promise<void> {
        const { error } = await supabase
            .from('pets')
            .update({ image_path: null })
            .eq('id', petId);

        if (error) {
            throw new Error('Erro ao remover a foto principal do pet.');
        }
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

