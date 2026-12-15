import { useEffect, useState } from 'react';
import { Layout } from '../components/Layout';
import { PetCard } from '../components/PetCard';
import { petService } from '../services/petService';
import type { Pet } from '../types/pet';

export function Pets() {
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function loadPets() {
      try {
        const data = await petService.listAvailablePets();
        if (mounted) {
          setPets(data);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Erro ao carregar pets.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadPets();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <Layout showUser>
      <section className="flex w-full max-w-5xl flex-col items-center gap-8 py-4">
        <h1 className="text-center text-base font-normal text-primary md:text-lg">
          Olá! Veja os amigos disponíveis para adoção!
        </h1>

        {loading && (
          <p className="text-sm text-gray-dark">Carregando amigos disponíveis...</p>
        )}

        {!loading && error && (
          <p className="text-sm text-coral">{error}</p>
        )}

        {!loading && !error && pets.length === 0 && (
          <p className="text-sm text-gray-dark">Nenhum pet disponível para adoção no momento.</p>
        )}

        {!loading && !error && pets.length > 0 && (
          <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pets.map((pet) => (
              <PetCard key={pet.id} pet={pet} />
            ))}
          </div>
        )}
      </section>
    </Layout>
  );
}