import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import petsIllustration from '../assets/pets.svg';
import { Layout } from '../components/Layout';
import { PetCard } from '../components/PetCard';
import { useFavorites } from '../contexts/FavoritesContext';
import { useAuth } from '../hooks/useAuth';
import { favoriteService } from '../services/favoriteService';
import type { Pet } from '../types/pet';

export function Favorites() {
  const { user } = useAuth();
  const { syncFavoriteIds } = useFavorites();
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    let mounted = true;

    async function loadFavorites() {
      try {
        const data = await favoriteService.listFavoritePets(user!.id);
        if (mounted) {
          setPets(data);
          syncFavoriteIds(data.map((item) => item.id));
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Erro ao carregar favoritos.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadFavorites();

    return () => {
      mounted = false;
    };
  }, [user, syncFavoriteIds]);

  function handleFavoriteChange(petId: string, isNowFavorite: boolean) {
    if (!isNowFavorite) {
      setPets((prev) => prev.filter((pet) => pet.id !== petId));
    }
  }

  return (
    <Layout showUser>
      <section className="flex w-full max-w-5xl flex-col items-center gap-8 py-4">
        <div className="w-full text-center">
          <h1 className="text-xl font-bold text-primary md:text-2xl">
            Meus Favoritos
          </h1>
          <p className="mt-1 text-xs font-medium text-primary md:text-sm">
            Os pets que conquistaram seu coração estão aqui!
          </p>
        </div>

        {loading && (
          <p className="text-sm text-gray-dark">Carregando seus favoritos...</p>
        )}

        {!loading && error && (
          <p className="text-sm text-coral">{error}</p>
        )}

        {!loading && !error && pets.length === 0 && (
          <div className="flex max-w-md flex-col items-center gap-4 py-6 text-center">
            <img
              src={petsIllustration}
              alt="Ilustração de cachorro e gato"
              className="h-44 w-auto object-contain md:h-52"
            />
            <h2 className="text-lg font-bold text-primary md:text-xl">
              Você ainda não tem favoritos!
            </h2>
            <p className="text-xs leading-relaxed text-gray-dark md:text-sm">
              Explore nossos pets e salve aqueles que conquistarem seu coração. Eles ficarão guardadinhos aqui!
            </p>
            <Link
              to="/pets"
              className="mt-1 inline-flex items-center justify-center rounded-md bg-coral px-6 py-3 text-xs font-semibold text-white transition-opacity hover:opacity-90 md:text-sm"
            >
              Explorar pets
            </Link>
          </div>
        )}

        {!loading && !error && pets.length > 0 && (
          <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pets.map((pet) => (
              <PetCard
                key={pet.id}
                pet={pet}
                onFavoriteChange={handleFavoriteChange}
              />
            ))}
          </div>
        )}
      </section>
    </Layout>
  );
}