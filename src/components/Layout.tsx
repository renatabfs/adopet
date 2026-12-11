import type { ReactNode } from 'react';
import { Header } from './Header';
import { Footer } from './Footer';
import patasSvg from '../assets/patas.svg';

interface LayoutProps {
  children: ReactNode;
  variant?: 'primary' | 'light';
  showUser?: boolean;
  showPaws?: boolean;
}

export function Layout({ children, variant = 'light', showUser = false, showPaws = false, }: LayoutProps) {
  const bgClass = variant === 'primary' ? 'bg-primary text-white' : 'bg-white text-gray-dark';

  return (
    <div className={`relative flex min-h-screen flex-col overflow-x-hidden ${bgClass}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-16 -top-16 h-64 w-80 rounded-br-[140px] bg-secondary md:h-72 md:w-[420px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 top-1/3 hidden h-96 w-24 rounded-l-[80px] bg-secondary md:block"
      />

      {showPaws && (
        <img
          src={patasSvg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 z-20 w-36 select-none md:w-52"
        />
      )}

      <Header showUser={showUser} />

      <main className="relative z-10 flex flex-1 flex-col items-center px-6 pb-12 pt-4 md:px-12">
        {children}
      </main>

      <Footer />
    </div>
  );
}