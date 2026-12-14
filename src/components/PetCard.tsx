import { MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Pet } from '../types/pet';

interface PetCardProps {
  pet: Pet;
}

const ACCENT_MAP = {
  coral: 'bg-coral',
  secondary: 'bg-secondary',
  primary: 'bg-primary',
};

export function PetCard({ pet }: PetCardProps) {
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
          <Link to={`/pets/${pet.id}`} className="hover:underline">
            <h2 className="text-base font-semibold text-primary">{pet.name}</h2>
          </Link>
          <ul className="mt-1 text-xs leading-relaxed text-gray-dark md:text-sm">
            <li>{pet.age}</li>
            <li>{pet.size}</li>
            <li>{pet.temperament}</li>
          </ul>
        </div>

        <div className="mt-2">
          <p className="text-xs text-gray-dark">{pet.location}</p>
          <Link
            to={`/contato?pet=${encodeURIComponent(pet.name)}`}
            className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-gray-dark transition-colors hover:text-primary"
          >
            <MessageCircle size={16} className="text-secondary" />
            <span>Falar com responsável</span>
          </Link>
        </div>
      </div>
    </article>
  );
}