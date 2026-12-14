import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { PetForm, type GalleryChanges } from '../components/PetForm';
import { useAuth } from '../hooks/useAuth';
import { petService } from '../services/petService';
import type { Pet, SavePetPayload } from '../types/pet';

export function EditPet() {
  const { id } = useParams<{ id: string }>();
  const { hash } = useLocation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [pet, setPet] = useState<Pet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let mounted = true;

    async function loadPet() {
      try {
        const foundPet = await petService.getPetById(id!);
        if (mounted) {
          setPet(foundPet);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Erro ao carregar pet.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadPet();

    return () => {
      mounted = false;
    };
  }, [id]);

  useEffect(() => {
    if (!loading && pet && hash === '#fotos') {
      document.getElementById('fotos')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [loading, pet, hash]);

  async function handleUpdatePet(data: SavePetPayload, gallery: GalleryChanges) {
    if (!user || !pet) return;

    await petService.updatePet(pet.id, data);

    for (const removedPhoto of gallery.removedExistingPhotos) {
      await petService.removePetPhoto(removedPhoto);
    }

    if (gallery.clearedLegacyCover && gallery.items.length === 0) {
      await petService.clearLegacyImagePath(pet.id);
    }

    const existingWithOrder = gallery.items
      .map((item, position) => ({ item, position }))
      .filter(({ item }) => item.kind === 'existing' && item.existingPhoto);

    if (existingWithOrder.length > 0) {
      await petService.updatePhotosOrder(
        existingWithOrder.map(({ item, position }) => ({
          id: item.existingPhoto!.id,
          position,
        })),
      );
    }

    const newFiles = gallery.items
      .map((item, position) => ({ item, position }))
      .filter(({ item }) => item.kind === 'new' && item.file)
      .map(({ item, position }) => ({
        file: item.file!,
        isCover: item.isCover,
        position,
      }));

    if (newFiles.length > 0) {
      await petService.addPetPhotos(pet.id, user.id, newFiles);
    }

    const existingCover = gallery.items.find(
      (item) => item.kind === 'existing' && item.isCover && item.existingPhoto,
    );
    if (existingCover?.existingPhoto && !existingCover.existingPhoto.isCover) {
      await petService.setCoverPhoto(pet.id, existingCover.existingPhoto.id);
    }

    navigate('/meus-pets');
  }

  return (
    <Layout showUser>
      <section className="flex w-full max-w-2xl flex-col items-center gap-6 py-4">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-primary md:text-2xl">
            Editar informações do pet
          </h1>
          <p className="mt-1 text-xs text-gray-dark md:text-sm">
            {pet
              ? `Atualize os dados ou substitua a foto de ${pet.name} para manter o anúncio sempre em dia.`
              : 'Carregando informações do anúncio...'}
          </p>
        </div>

        {loading && <p className="text-sm text-gray-dark">Carregando...</p>}
        {!loading && error && <p className="text-sm text-coral">{error}</p>}

        {!loading && !error && pet && (
          <PetForm
            initialData={pet}
            submitLabel="Salvar alterações"
            onSubmitPet={handleUpdatePet}
            onCancel={() => navigate('/meus-pets')}
          />
        )}
      </section>
    </Layout>
  );
}
