import { useState, type MouseEvent } from 'react';
import { Heart, MessageCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useFavorites } from '../contexts/FavoritesContext';
import { useChat } from '../contexts/ChatContext';
import { useAuth } from '../hooks/useAuth';
import type { Pet } from '../types/pet';

interface PetCardProps {
  pet: Pet;
  onFavoriteChange?: (petId: string, isFavorite: boolean) => void;
}

const ACCENT_MAP = {
  coral: 'bg-coral ring-2 ring-coral/60',
  secondary: 'bg-secondary ring-2 ring-secondary/60',
  primary: 'bg-primary ring-2 ring-primary/60',
};

export function PetCard({ pet, onFavoriteChange }: PetCardProps) {
  const { user } = useAuth();
  const { isFavorite, isToggling, toggleFavorite } = useFavorites();
  const { startConversation } = useChat();
  const navigate = useNavigate();

  const [favoriteError, setFavoriteError] = useState('');
  const [startingChat, setStartingChat] = useState(false);
  const [chatError, setChatError] = useState('');

  const isOwner = Boolean(user && user.id === pet.ownerId);
  const favorited = isFavorite(pet.id);
  const toggling = isToggling(pet.id);
  const canFavorite = Boolean(user && !isOwner && (pet.status === 'available' || favorited));

  async function handleToggleFavorite(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!canFavorite || toggling) return;

    setFavoriteError('');
    try {
      const nextState = await toggleFavorite(pet.id);
      onFavoriteChange?.(pet.id, nextState);
    } catch (err) {
      setFavoriteError(err instanceof Error ? err.message : 'Erro ao atualizar favorito.');
    }
  }

  async function handleStartConversation(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();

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
    <article className="flex items-center gap-4 rounded-md bg-gray-light p-4 shadow-xs transition-shadow hover:shadow-md">
      <Link
        to={`/pets/${pet.id}`}
        aria-label={`Ver detalhes de ${pet.name}`}
        className={`flex h-28 w-28 shrink-0 items-center justify-center rounded-full ${ACCENT_MAP[pet.accentColor ?? 'primary']} text-3xl font-bold text-white transition-transform hover:scale-105`}
      >
        {pet.image ? (
          <img src={pet.image} alt={pet.name} className="h-full w-full rounded-full object-cover" />
        ) : (
          <span>{pet.name[0]}</span>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-2">
        <div>
          <div className="flex items-start justify-between gap-2">
            <Link to={`/pets/${pet.id}`} className="hover:underline">
              <h2 className="text-base font-semibold text-primary">{pet.name}</h2>
            </Link>

            {canFavorite && (
              <button
                type="button"
                onClick={handleToggleFavorite}
                disabled={toggling}
                aria-label={
                  favorited
                    ? `Remover ${pet.name} dos favoritos`
                    : `Adicionar ${pet.name} aos favoritos`
                }
                aria-pressed={favorited}
                title={favorited ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer disabled:cursor-wait ${favorited
                  ? 'bg-coral/15 text-coral'
                  : 'text-gray-dark/60 hover:bg-white hover:text-coral'
                  }`}
              >
                <Heart
                  size={18}
                  className={toggling ? 'animate-pulse' : undefined}
                  fill={favorited ? 'currentColor' : 'none'}
                />
              </button>
            )}
          </div>

          <ul className="mt-1 text-xs leading-relaxed text-gray-dark md:text-sm">
            <li>{pet.age}</li>
            <li>{pet.size}</li>
            <li>{pet.temperament}</li>
          </ul>
        </div>

        <div className="mt-2">
          <p className="text-xs text-gray-dark">{pet.location}</p>
          {!isOwner && pet.status === 'available' && (
            <button
              type="button"
              onClick={handleStartConversation}
              disabled={startingChat}
              className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-gray-dark transition-colors hover:text-primary cursor-pointer disabled:cursor-wait disabled:opacity-60"
            >
              <MessageCircle size={16} className="text-secondary" />
              <span>{startingChat ? 'Abrindo conversa...' : 'Falar com responsável'}</span>
            </button>
          )}
          {favoriteError && (
            <p className="mt-1 text-[11px] text-coral">{favoriteError}</p>
          )}
          {chatError && (
            <p className="mt-1 text-[11px] text-coral">{chatError}</p>
          )}
        </div>
      </div>
    </article >
  );
}