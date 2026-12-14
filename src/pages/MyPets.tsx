import { useEffect, useState } from 'react';
import { Archive, Images, Pencil, Plus, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { petService } from '../services/petService';
import type { Pet, PetStatus } from '../types/pet';

const STATUS_BADGE: Record<PetStatus, { label: string; className: string }> = {
  available: { label: 'Disponível', className: 'bg-secondary/15 text-secondary' },
  pending: { label: 'Em processo', className: 'bg-primary/15 text-primary' },
  adopted: { label: 'Adotado', className: 'bg-secondary/20 text-secondary' },
  archived: { label: 'Arquivado', className: 'bg-gray-medium/30 text-gray-dark' },
};

export function MyPets() {
  const { user } = useAuth();
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let mounted = true;

    async function loadMyPets() {
      try {
        const data = await petService.listMyPets(user!.id);
        if (mounted) {
          setPets(data);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Erro ao carregar seus pets.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadMyPets();

    return () => {
      mounted = false;
    };
  }, [user]);

  async function handleToggleArchive(pet: Pet) {
    const nextStatus: PetStatus = pet.status === 'archived' ? 'available' : 'archived';
    setUpdatingId(pet.id);

    try {
      await petService.updatePetStatus(pet.id, nextStatus);
      setPets((prev) =>
        prev.map((item) => (item.id === pet.id ? { ...item, status: nextStatus } : item)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível alterar o status.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <Layout showUser>
      <section className="flex w-full max-w-6xl flex-col gap-8 py-4">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-semibold text-primary md:text-2xl">
              Meus pets cadastrados
            </h1>
            <p className="mt-1 text-xs text-gray-dark md:text-sm">
              Acompanhe os anúncios dos animais sob sua responsabilidade, atualize informações ou arquive quando encontrarem um lar.
            </p>
          </div>

          <Link
            to="/pets/novo"
            className="inline-flex shrink-0 items-center gap-2 rounded-md bg-coral px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
          >
            <Plus size={18} />
            <span>Cadastrar novo pet</span>
          </Link>
        </div>

        {loading && <p className="text-center text-sm text-gray-dark">Carregando seus pets...</p>}
        {!loading && error && <p className="text-center text-sm text-coral">{error}</p>}

        {!loading && !error && pets.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-lg bg-gray-light p-8 text-center">
            <p className="text-sm text-gray-dark">
              Você ainda não cadastrou nenhum animal para adoção.
            </p>
            <Link
              to="/pets/novo"
              className="text-sm font-semibold text-primary hover:underline"
            >
              Cadastrar meu primeiro pet
            </Link>
          </div>
        )}

        {!loading && !error && pets.length > 0 && (
          <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pets.map((pet) => {
              const statusInfo = STATUS_BADGE[pet.status ?? 'available'];
              const isArchived = pet.status === 'archived';

              return (
                <article
                  key={pet.id}
                  className="flex items-center gap-4 rounded-md bg-gray-light p-4 shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-2xl font-bold text-white">
                    {pet.image ? (
                      <img src={pet.image} alt={pet.name} className="h-full w-full object-cover" />
                    ) : (
                      <span>{pet.name[0]}</span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-base font-semibold text-primary">{pet.name}</h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusInfo.className}`}
                        >
                          {statusInfo.label}
                        </span>
                      </div>

                      <ul className="mt-1 text-xs leading-relaxed text-gray-dark">
                        <li>{pet.age}</li>
                        <li>{pet.size}</li>
                        <li>{pet.location}</li>
                      </ul>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-gray-medium/30 pt-2 text-xs font-medium">
                      <Link
                        to={`/pets/editar/${pet.id}`}
                        className="inline-flex items-center gap-1 text-gray-dark transition-colors hover:text-primary"
                      >
                        <Pencil size={14} className="text-secondary" />
                        <span>Editar</span>
                      </Link>

                      <Link
                        to={`/pets/editar/${pet.id}#fotos`}
                        className="inline-flex items-center gap-1 text-gray-dark transition-colors hover:text-primary"
                      >
                        <Images size={14} className="text-primary" />
                        <span>
                          Fotos{typeof pet.photoCount === 'number' ? ` (${pet.photoCount})` : ''}
                        </span>
                      </Link>

                      <button
                        type="button"
                        disabled={updatingId === pet.id}
                        onClick={() => handleToggleArchive(pet)}
                        className={`inline-flex items-center gap-1 transition-colors cursor-pointer ${isArchived
                            ? 'text-primary hover:opacity-80'
                            : 'text-gray-dark hover:text-coral'
                          }`}
                      >
                        {isArchived ? (
                          <>
                            <RotateCcw size={14} />
                            <span>Reativar</span>
                          </>
                        ) : (
                          <>
                            <Archive size={14} />
                            <span>Arquivar</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </Layout>
  );
}
