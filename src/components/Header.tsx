import { Heart, Home, LogOut, Mail, User } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from './Logo';
import { useAuth } from '../hooks/useAuth';
import { useChat } from '../contexts/ChatContext';

interface HeaderProps {
  showUser?: boolean;
  showNav?: boolean;
}

export function Header({ showUser = false, showNav = true }: HeaderProps) {
  const { user, isAdmin, logout } = useAuth();
  const { totalUnreadCount } = useChat();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const logoDestination = user ? '/pets' : '/';
  const mailDestination = user ? '/mensagens' : '/contato';

  async function handleLogout() {
    await logout();
    navigate('/');
  }
  return (
    <header className="relative z-20 flex w-full items-center justify-between px-6 py-5 md:px-12 lg:px-20">
      <div className="flex items-center gap-8 md:gap-12">
        <Link
          to={logoDestination}
          aria-label={user ? 'Ir para catálogo de pets' : 'Página inicial AdoPet'}
        >
          <Logo variant="cream" className="h-[31px] w-[128px] md:h-[31px]" />
        </Link>
        {showNav && (
          <nav className="flex items-center gap-6" aria-label="Navegação principal">
            <Link
              to="/pets"
              className="text-white transition-opacity hover:opacity-80"
              aria-label="Lista de animais"
            >
              <Home size={22} />
            </Link>
            <Link
              to={mailDestination}
              className="relative inline-flex items-center text-white transition-opacity hover:opacity-80"
              aria-label={
                user
                  ? totalUnreadCount > 0
                    ? `Mensagens (${totalUnreadCount} não lidas)`
                    : 'Mensagens'
                  : 'Contato'
              }
            >
              <Mail size={22} />
              {user && totalUnreadCount > 0 && (
                <span className="absolute -right-2.5 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-coral px-1 text-[10px] font-bold leading-none text-white shadow-xs">
                  {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
                </span>
              )}
            </Link>
          </nav>
        )}
      </div>

      {showUser && (
        <div className="flex items-center gap-4 md:gap-6">
          <nav className="flex items-center gap-4 text-xs font-medium md:gap-6 md:text-sm" aria-label="Menu do responsável">
            <Link
              to="/favoritos"
              className={`inline-flex items-center gap-1 pb-0.5 transition-colors ${pathname === '/favoritos'
                ? 'border-b-2 border-primary font-semibold text-primary'
                : 'text-gray-dark hover:text-primary'
                }`}
            >
              <Heart
                size={15}
                className={pathname === '/favoritos' ? 'text-coral' : undefined}
                fill={pathname === '/favoritos' ? 'currentColor' : 'none'}
              />
              <span>Favoritos</span>
            </Link>
            <Link
              to="/meus-pets"
              className={`pb-0.5 transition-colors ${pathname === '/meus-pets'
                ? 'border-b-2 border-primary font-semibold text-primary'
                : 'text-gray-dark hover:text-primary'
                }`}
            >
              Meus pets
            </Link>
            <Link
              to="/pets/novo"
              className={`pb-0.5 transition-colors ${pathname === '/pets/novo'
                ? 'border-b-2 border-primary font-semibold text-primary'
                : 'text-gray-dark hover:text-primary'
                }`}
            >
              Cadastrar pet
            </Link>
            {isAdmin && (
              <Link
                to="/admin/verificacoes"
                className={`pb-0.5 transition-colors ${pathname === '/admin/verificacoes'
                  ? 'border-b-2 border-primary font-semibold text-primary'
                  : 'text-gray-dark hover:text-primary'
                  }`}
              >
                Verificações
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/perfil"
              className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-secondary bg-white/10 text-secondary transition-transform hover:scale-105"
              aria-label="Perfil do usuário"
            >
              {user?.avatar ? (
                <img src={user.avatar} alt="Foto de perfil" className="h-full w-full object-cover" />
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
        </div>
      )}
    </header>
  );
}