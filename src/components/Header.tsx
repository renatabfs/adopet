import { Home, LogOut, Mail, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from './Logo';
import { useAuth } from '../hooks/useAuth';

interface HeaderProps {
  showUser?: boolean;
}

export function Header({ showUser = false, userAvatar }: HeaderProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }
  return (
    <header className="relative z-20 flex w-full items-center justify-between px-6 py-8 md:px-12 lg:px-20">
      <div className="flex items-center gap-8 md:gap-12">
        <Link to="/" aria-label="Página inicial AdoPet">
          <Logo variant="cream" className="h-[31px] w-[128px] md:h-[31px]" />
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
        <div className="flex items-center gap-3">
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

          <button
            type="button"
            onClick={handleLogout}
            className="flex h-9 w-9 items-center justify-center rounded-full text-secondary transition-colors hover:bg-secondary/10 cursor-pointer"
            aria-label="Sair da conta"
            title="Sair"
          >
            <LogOut size={18} />
          </button>
        </div>
      )}
    </header>
  );
}