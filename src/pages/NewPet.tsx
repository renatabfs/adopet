import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { PetForm } from '../components/PetForm';
import { useAuth } from '../hooks/useAuth';
import { petService } from '../services/petService';
import type { SavePetPayload } from '../types/pet';

export function NewPet() {
  const { user } = useAuth();
  const navigate = useNavigate();

  async function handleCreatePet(data: SavePetPayload, imageFile: File | null) {
    if (!user) return;

    let imagePath: string | undefined;
    if (imageFile) {
      imagePath = await petService.uploadPetImage(user.id, imageFile);
    }

    await petService.createPet(user.id, {
      ...data,
      imagePath,
    });

    navigate('/meus-pets');
  }

  return (
    <Layout showUser>
      <section className="flex w-full max-w-2xl flex-col items-center gap-6 py-4">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-primary md:text-2xl">
            Vamos encontrar um lar para seu pet?
          </h1>
          <p className="mt-1 text-xs text-gray-dark md:text-sm">
            Preencha os dados do animal para que futuros adotantes possam conhecê-lo melhor.
          </p>
        </div>

        <PetForm
          submitLabel="Cadastrar pet"
          onSubmitPet={handleCreatePet}
          onCancel={() => navigate('/meus-pets')}
        />
      </section>
    </Layout>
  );
}
