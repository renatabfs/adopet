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

function resolveStorageImage(bucket: string, imagePath: string | null | undefined): string | undefined {
    if (!imagePath) return undefined;
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
        return imagePath;
    }
    const { data } = supabase.storage.from(bucket).getPublicUrl(imagePath);
    return data.publicUrl;
}

function resolvePetImage(imagePath: string | null): string | undefined {
    return resolveStorageImage('pets', imagePath);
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
    async listAvailablePetsByOwner(ownerId: string): Promise<Pet[]> {
        const { data, error } = await supabase
            .from('pets')
            .select(`${PET_COLUMNS}, pet_photos ( id, pet_id, image_path, is_cover, position )`)
            .eq('owner_id', ownerId)
            .eq('status', 'available')
            .order('created_at', { ascending: false });

        if (error) {
            throw new Error('Não foi possível carregar os pets disponíveis deste perfil.');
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

        interface PublicProfileRow {
            id: string;
            name: string | null;
            city: string | null;
            avatar_path: string | null;
        }

        const row = data as unknown as PetRow;
        const mapped = mapPetRow(row);

        const { data: profilesData, error: profileError } = await supabase.rpc(
            'get_public_profiles',
            { p_user_ids: [row.owner_id] },
        );

        let ownerProfile: PublicProfileRow | undefined;

        if (profileError) {
            console.error('Erro ao buscar perfil público do responsável:', profileError);
        } else if (Array.isArray(profilesData)) {
            ownerProfile = (profilesData as PublicProfileRow[]).find(
                (profile) => profile.id === row.owner_id,
            );
        }

        return {
            ...mapped,
            ownerName: ownerProfile?.name ?? 'Responsável pelo pet',
            ownerCity: ownerProfile?.city ?? undefined,
            ownerAvatar: resolveStorageImage('avatars', ownerProfile?.avatar_path),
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
        const hasNewCover = items.some((item) => item.isCover);
        let previousCoverId: string | null = null;
        let coverWasUnset = false;

        try {
            for (const item of items) {
                const imagePath = await this.uploadPetImage(ownerId, item.file);
                uploaded.push({
                    imagePath,
                    isCover: item.isCover,
                    position: item.position,
                });
            }

            if (hasNewCover) {
                const { data: currentCover, error: fetchCoverError } = await supabase
                    .from('pet_photos')
                    .select('id')
                    .eq('pet_id', petId)
                    .eq('is_cover', true)
                    .maybeSingle();

                if (fetchCoverError) {
                    throw new Error('Erro ao verificar a foto principal atual.');
                }

                previousCoverId = currentCover?.id ?? null;

                if (previousCoverId) {
                    const { error: resetError } = await supabase
                        .from('pet_photos')
                        .update({ is_cover: false })
                        .eq('id', previousCoverId);

                    if (resetError) {
                        throw new Error('Erro ao atualizar a foto principal anterior.');
                    }

                    coverWasUnset = true;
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
            const compensationNotes: string[] = [];

            if (coverWasUnset && previousCoverId) {
                const { error: restoreCoverError } = await supabase
                    .from('pet_photos')
                    .update({ is_cover: true })
                    .eq('id', previousCoverId);

                if (restoreCoverError) {
                    console.error('Falha ao restaurar foto principal anterior:', restoreCoverError);
                    compensationNotes.push('não foi possível restaurar a foto principal anterior');
                }
            }

            if (uploaded.length > 0) {
                const pathsToRollback = uploaded.map((u) => u.imagePath);
                const { error: rollbackError } = await supabase.storage
                    .from('pets')
                    .remove(pathsToRollback);

                if (rollbackError) {
                    console.error('Falha ao limpar arquivos enviados no Storage:', rollbackError);
                    compensationNotes.push('alguns arquivos temporários não puderam ser limpos');
                }
            }

            const baseMessage =
                err instanceof Error ? err.message : 'Erro ao processar as fotos do pet.';

            if (compensationNotes.length > 0) {
                throw new Error(`${baseMessage} (${compensationNotes.join('; ')}).`);
            }

            throw new Error(baseMessage);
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
        const { error: rpcError } = await supabase.rpc('remove_pet_photo', {
            p_photo_id: photo.id,
        });

        if (rpcError) {
            throw new Error('Erro ao remover a foto e atualizar a capa do anúncio.');
        }

        if (!photo.imagePath.startsWith('http://') && !photo.imagePath.startsWith('https://')) {
            const { error: storageError } = await supabase.storage
                .from('pets')
                .remove([photo.imagePath]);

            if (storageError) {
                console.error('Falha ao excluir arquivo físico no Storage:', storageError);
                throw new Error(
                    'A foto foi removida do anúncio, mas não foi possível apagar o arquivo físico no armazenamento.',
                );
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

