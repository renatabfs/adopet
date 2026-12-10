import type { ReactNode } from 'react';
import { Header } from './Header';
import { Footer } from './Footer';

interface LayoutProps {
  children: ReactNode;
  variant?: 'primary' | 'light';
  showUser?: boolean;
}

export function Layout({ children, variant = 'light', showUser = false }: LayoutProps) {
  const bgClass = variant === 'primary' ? 'bg-primary text-white' : 'bg-white text-gray-dark';

  return (
    <div className={`relative flex min-h-screen flex-col overflow-x-hidden ${bgClass}`}>
      {/* Onda decorativa superior esquerda */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-16 -top-16 h-64 w-80 rounded-br-[140px] bg-secondary md:h-72 md:w-[420px]"
      />

      {/* Onda decorativa lateral direita */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 top-1/3 hidden h-96 w-24 rounded-l-[80px] bg-secondary md:block"
      />

      <Header showUser={showUser} />

      <main className="relative z-10 flex flex-1 flex-col items-center px-6 pb-12 pt-4 md:px-12">
        {children}
      </main>

      <Footer />
    </div>
  );
}