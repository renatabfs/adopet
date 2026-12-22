import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  MapPin,
  MessageCircle,
  PawPrint,
  Pencil,
  User,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useFavorites } from '../contexts/FavoritesContext';
import { useChat } from '../contexts/ChatContext';
import { useAuth } from '../hooks/useAuth';
import { petService } from '../services/petService';
import type { Pet, PetStatus } from '../types/pet';

const STATUS_STEPS: { key: PetStatus; label: string }[] = [
  { key: 'available', label: 'Disponível' },
  { key: 'pending', label: 'Em andamento' },
  { key: 'adopted', label: 'Adotado' },
];

const STATUS_BANNER: Record<PetStatus, string> = {
  available: 'Disponível para adoção',
  pending: 'Adoção em andamento',
  adopted: 'Já encontrou um lar',
  archived: 'Anúncio arquivado',
};

export function PetDetails() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { isFavorite, isToggling, toggleFavorite } = useFavorites();
  const { startConversation } = useChat();
  const navigate = useNavigate();

  const [pet, setPet] = useState<Pet | null>(null);
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [favoriteError, setFavoriteError] = useState('');
  const [startingChat, setStartingChat] = useState(false);
  const [chatError, setChatError] = useState('');

  useEffect(() => {
    if (!id) return;
    let mounted = true;

    async function loadPet() {
      try {
        const data = await petService.getPetById(id!);
        if (mounted) {
          setPet(data);
          const cover = data.photos?.find((p) => p.isCover) ?? data.photos?.[0];
          setSelectedPhotoUrl(cover?.url ?? data.image);
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Erro ao carregar detalhes do pet.');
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

  const isOwner = Boolean(user && pet && user.id === pet.ownerId);
  const currentStatus: PetStatus = pet?.status ?? 'available';
  const favorited = pet ? isFavorite(pet.id) : false;
  const togglingFavorite = pet ? isToggling(pet.id) : false;
  const canFavorite = Boolean(
    user && pet && !isOwner && (currentStatus === 'available' || favorited),
  );

  async function handleToggleFavorite() {
    if (!pet || !canFavorite || togglingFavorite) return;
    setFavoriteError('');
    try {
      await toggleFavorite(pet.id);
    } catch (err) {
      setFavoriteError(err instanceof Error ? err.message : 'Erro ao atualizar favorito.');
    }
  }

  async function handleStartConversation() {
    if (!pet) return;

    if (!user) {
      navigate('/login');
      return;
    }

    if (isOwner || startingChat) return;

    if (!pet.ownerId) {
      setChatError('Não foi possível identificar o responsável por este pet.');
      return;
    }

    setChatError('');
    setStartingChat(true);
    try {
      const conversation = await startConversation(pet.id, pet.ownerId);
      navigate(`/mensagens/${conversation.id}`);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Não foi possível iniciar a conversa.');
    } finally {
      setStartingChat(false);
    }
  }

  return (
    <Layout showUser>
      <section className="flex w-full max-w-5xl flex-col gap-6 py-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/pets"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition-opacity hover:opacity-80 md:text-sm"
          >
            <ArrowLeft size={16} />
            <span>Voltar para pets</span>
          </Link>

          {pet && (
            <div
              className="inline-flex items-center gap-1 rounded-full bg-gray-light p-1 text-xs"
              aria-label="Status do pet"
            >
              {STATUS_STEPS.map((step) => {
                const active = currentStatus === step.key;
                return (
                  <span
                    key={step.key}
                    className={`rounded-full px-3 py-1 font-medium transition-colors ${active
                      ? 'bg-white font-semibold text-primary shadow-xs'
                      : 'text-gray-dark/70'
                      }`}
                  >
                    {step.label}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {loading && (
          <p className="py-12 text-center text-sm text-gray-dark">
            Carregando informações do pet...
          </p>
        )}

        {!loading && error && (
          <div className="flex flex-col items-center gap-3 rounded-lg bg-gray-light p-8 text-center">
            <p className="text-sm text-coral">{error}</p>
            <Link to="/pets" className="text-sm font-semibold text-primary hover:underline">
              Ver todos os pets disponíveis
            </Link>
          </div>
        )}

        {!loading && !error && pet && (
          <>
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              <div className="flex flex-col items-center gap-3 lg:col-span-5">
                <div className="flex w-full items-center justify-center rounded-xl bg-gray-light p-4">
                  <div className="flex aspect-square max-h-[320px] w-full max-w-[320px] items-center justify-center overflow-hidden rounded-lg bg-secondary/15 text-6xl font-bold text-secondary sm:max-h-[340px] sm:max-w-[340px]">
                    {selectedPhotoUrl ? (
                      <img
                        src={selectedPhotoUrl}
                        alt={pet.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>{pet.name[0]}</span>
                    )}
                  </div>
                </div>

                {pet.photos && pet.photos.length > 0 && (
                  <div className="flex w-full flex-wrap items-center justify-start gap-2.5">
                    {pet.photos.map((photo, index) => {
                      const isSelected = selectedPhotoUrl === photo.url;
                      return (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => setSelectedPhotoUrl(photo.url)}
                          aria-label={`Ver foto ${index + 1} de ${pet.name}`}
                          className={`h-16 w-16 overflow-hidden rounded-md border-2 bg-gray-light transition-all cursor-pointer ${isSelected
                            ? 'border-primary ring-2 ring-primary/25'
                            : 'border-transparent opacity-80 hover:opacity-100'
                            }`}
                        >
                          <img
                            src={photo.url}
                            alt={`Miniatura ${index + 1} de ${pet.name}`}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between gap-5 lg:col-span-7">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary/15 px-3 py-1 text-xs font-semibold text-secondary">
                      <PawPrint size={14} />
                      <span>{STATUS_BANNER[currentStatus]}</span>
                    </span>

                    {isOwner && (
                      <Link
                        to={`/pets/editar/${pet.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-gray-medium/60 bg-white px-3 py-1 text-xs font-medium text-gray-dark transition-colors hover:border-primary hover:text-primary"
                      >
                        <Pencil size={13} />
                        <span>Editar anúncio</span>
                      </Link>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <h1 className="text-2xl font-bold text-primary md:text-3xl">{pet.name}</h1>

                      {canFavorite && (
                        <button
                          type="button"
                          onClick={handleToggleFavorite}
                          disabled={togglingFavorite}
                          aria-label={
                            favorited
                              ? `Remover ${pet.name} dos favoritos`
                              : `Adicionar ${pet.name} aos favoritos`
                          }
                          aria-pressed={favorited}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-wait ${favorited
                            ? 'border-coral/30 bg-coral/15 text-coral'
                            : 'border-gray-medium/60 bg-white text-gray-dark hover:border-coral hover:text-coral'
                            }`}
                        >
                          <Heart
                            size={15}
                            className={togglingFavorite ? 'animate-pulse' : undefined}
                            fill={favorited ? 'currentColor' : 'none'}
                          />
                          <span>{favorited ? 'Favoritado' : 'Favoritar'}</span>
                        </button>
                      )}
                    </div>
                    {favoriteError && (
                      <p className="mt-1 text-xs text-coral">{favoriteError}</p>
                    )}
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-gray-dark md:text-sm">
                      <MapPin size={15} className="text-secondary" />
                      <span>{pet.location}</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3 rounded-lg bg-gray-light p-4">
                    <div>
                      <span className="block text-[11px] font-medium text-gray-dark/80">Idade</span>
                      <span className="mt-0.5 block text-xs font-semibold text-gray-dark md:text-sm">
                        {pet.age}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[11px] font-medium text-gray-dark/80">Porte</span>
                      <span className="mt-0.5 block text-xs font-semibold text-gray-dark md:text-sm">
                        {pet.size}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[11px] font-medium text-gray-dark/80">
                        Temperamento
                      </span>
                      <span className="mt-0.5 block text-xs font-semibold text-gray-dark md:text-sm">
                        {pet.temperament}
                      </span>
                    </div>
                  </div>

                  {currentStatus === 'available' ? (
                    !isOwner && (
                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={handleStartConversation}
                          disabled={startingChat}
                          className="flex w-full items-center justify-center gap-2 rounded-md bg-coral px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-coral-hover cursor-pointer disabled:cursor-wait disabled:opacity-60"
                        >
                          <MessageCircle size={18} />
                          <span>{startingChat ? 'Abrindo conversa...' : 'Quero adotar'}</span>
                        </button>
                        <p className="text-center text-[11px] text-gray-dark/80">
                          Ao clicar, você inicia uma conversa com quem cuida de {pet.name}.
                        </p>
                      </div>
                    )
                  ) : (
                    <div className="rounded-md bg-gray-light px-4 py-3 text-center text-xs font-medium text-gray-dark">
                      {currentStatus === 'pending' &&
                        'Este pet já está com adoção em andamento no momento.'}
                      {currentStatus === 'adopted' &&
                        'Este pet já encontrou um lar e foi adotado.'}
                      {currentStatus === 'archived' &&
                        'Este anúncio está arquivado e indisponível no momento.'}
                    </div>
                  )}

                  {chatError && (
                    <p className="text-center text-xs text-coral">{chatError}</p>
                  )}
                </div>

                <div className="flex flex-col gap-3 rounded-lg bg-gray-light p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary/20 text-secondary">
                      {pet.ownerAvatar ? (
                        <img
                          src={pet.ownerAvatar}
                          alt={pet.ownerName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User size={22} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-gray-dark">
                          {pet.ownerName}
                        </span>
                        <span className="rounded-full bg-secondary/15 px-2.5 py-0.5 text-[11px] font-semibold text-secondary">
                          Responsável
                        </span>
                      </div>
                      <p className="text-xs text-gray-dark/80">
                        {pet.ownerCity || pet.location}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {pet.ownerId && (
                      <Link
                        to={`/perfil/${pet.ownerId}`}
                        className="inline-flex w-fit items-center gap-1.5 rounded-md border border-gray-medium/60 bg-white px-4 py-2 text-xs font-medium text-gray-dark transition-colors hover:border-primary hover:text-primary"
                      >
                        <User size={14} className="text-primary" />
                        <span>Ver perfil</span>
                      </Link>
                    )}

                    {currentStatus === 'available' && !isOwner && (
                      <button
                        type="button"
                        onClick={handleStartConversation}
                        disabled={startingChat}
                        className="inline-flex w-fit items-center gap-1.5 rounded-md border border-gray-medium/60 bg-white px-4 py-2 text-xs font-medium text-gray-dark transition-colors hover:border-primary hover:text-primary cursor-pointer disabled:cursor-wait disabled:opacity-60"
                      >
                        <MessageCircle size={14} className="text-secondary" />
                        <span>{startingChat ? 'Abrindo conversa...' : 'Falar com responsável'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 rounded-xl bg-gray-light p-6 md:grid-cols-12 md:p-8">
              <div className="flex flex-col gap-3 md:col-span-7">
                <h2 className="text-base font-semibold text-primary md:text-lg">
                  Conheça melhor esse amigo
                </h2>
                {pet.description?.trim() ? (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-gray-dark md:text-sm">
                    {pet.description}
                  </p>
                ) : (
                  <p className="text-xs italic text-gray-dark/70 md:text-sm">
                    O responsável ainda não adicionou uma descrição para este pet.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-3 border-t border-gray-medium/30 pt-4 md:col-span-5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                <h3 className="text-xs font-semibold text-primary md:text-sm">
                  Resumo do perfil
                </h3>
                <ul className="flex flex-col gap-2 text-xs text-gray-dark">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="shrink-0 text-secondary" />
                    <span>{pet.temperament}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="shrink-0 text-secondary" />
                    <span>{pet.size}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="shrink-0 text-secondary" />
                    <span>Idade: {pet.age}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} className="shrink-0 text-secondary" />
                    <span>Localização: {pet.location}</span>
                  </li>
                </ul>
              </div>
            </div>
          </>
        )}
      </section>
    </Layout>
  );
}
