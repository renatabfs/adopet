import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { PetForm, type GalleryChanges } from '../components/PetForm';
import { useAuth } from '../hooks/useAuth';
import { petService } from '../services/petService';
import type { SavePetPayload } from '../types/pet';

export function NewPet() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const createdPetIdRef = useRef<string | null>(null);
  const [partialError, setPartialError] = useState<{ petId: string; message: string } | null>(null);

  async function handleCreatePet(data: SavePetPayload, gallery: GalleryChanges) {
    if (!user) return;
    setPartialError(null);

    let petId = createdPetIdRef.current;

    if (!petId) {
      const created = await petService.createPet(user.id, data);
      petId = created.id;
      createdPetIdRef.current = petId;
    } else {
      await petService.updatePet(petId, data);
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
      try {
        await petService.addPetPhotos(petId, user.id, newFiles);
      } catch (err) {
        const detail = err instanceof Error ? err.message : 'Falha no envio das imagens.';
        setPartialError({
          petId,
          message: `O anúncio de "${data.name}" foi cadastrado, mas ocorreu um erro ao enviar as fotos (${detail}). Você pode tentar salvar novamente ou gerenciar as fotos em Meus Pets.`,
        });
        throw new Error('Falha ao enviar as fotos. Veja o aviso acima para continuar.');
      }
    }

    navigate('/meus-pets');
  }

  return (
    <Layout>
      <section className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center px-6 py-8 md:px-10 md:py-10">
        <h1 className="mb-2 text-center text-base font-medium text-primary md:text-lg">
          Cadastrar novo pet
        </h1>
        <p className="mb-6 max-w-md text-center text-xs text-gray-dark md:text-sm">
          Preencha as informações do animal para disponibilizá-lo para adoção responsável.
        </p>

        {partialError && (
          <div className="mb-4 flex w-full flex-col gap-2 rounded-lg border border-coral/40 bg-coral/10 p-4 text-xs text-gray-dark md:text-sm">
            <p className="font-semibold text-coral">Anúncio criado sem as fotos</p>
            <p>{partialError.message}</p>
            <div className="flex flex-wrap gap-3 pt-1 font-semibold text-primary">
              <Link to={`/pets/editar/${partialError.petId}#fotos`} className="underline">
                Gerenciar fotos deste anúncio
              </Link>
              <Link to="/meus-pets" className="underline">
                Ir para Meus Pets
              </Link>
            </div>
          </div>
        )}

        <PetForm
          submitLabel={partialError ? 'Tentar enviar fotos novamente' : 'Cadastrar pet'}
          onSubmitPet={handleCreatePet}
          onCancel={() => navigate('/meus-pets')}
        />
      </section>
    </Layout>
  );
}
