import { Home, Mail, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from './Logo';

interface HeaderProps {
  showUser?: boolean;
  userAvatar?: string;
}

export function Header({ showUser = false, userAvatar }: HeaderProps) {
  return (
    <header className="relative z-20 flex w-full items-center justify-between px-6 py-8 md:px-12 lg:px-20">
      <div className="flex items-center gap-8 md:gap-12">
        <Link to="/" aria-label="Página inicial AdoPet">
          <Logo variant="cream" className="text-2xl md:text-3xl" />
        </Link>

        <nav className="flex items-center gap-6" aria-label="Navegação principal">
          <Link
            to="/pets"
            className="text-white transition-opacity hover:opacity-80"
            aria-label="Lista de animais"
          >
            <Home size={22} />
          </Link>
          <Link
            to="/contato"
            className="text-white transition-opacity hover:opacity-80"
            aria-label="Contato"
          >
            <Mail size={22} />
          </Link>
        </nav>
      </div>

      {showUser && (
        <Link
          to="/perfil"
          className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-secondary bg-white/10 text-secondary transition-transform hover:scale-105"
          aria-label="Perfil do usuário"
        >
          {userAvatar ? (
            <img src={userAvatar} alt="Foto de perfil" className="h-full w-full object-cover" />
          ) : (
            <User size={22} />
          )}
        </Link>
      )}
    </header>
  );
}