import type { ReactNode } from 'react';
import { Header } from './Header';
import { Footer } from './Footer';
import patasSvg from '../assets/patas.svg';

interface LayoutProps {
  children: ReactNode;
  variant?: 'primary' | 'light';
  showUser?: boolean;
   showNav?: boolean;
  showPaws?: boolean;
}

export function Layout({ children, variant = 'light', showUser = false, showNav = true, showPaws = false, }: LayoutProps) {
  const bgClass = variant === 'primary' ? 'bg-primary text-white' : 'bg-white text-gray-dark';

  return (
    <div className={`relative flex min-h-screen flex-col overflow-x-hidden ${bgClass}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 560 340"
        fill="none"
        className="pointer-events-none absolute left-0 top-0 w-[300px] text-secondary md:w-[440px] lg:w-[500px]"
      >
        <path
          d="M0 0H515C485 115 390 155 245 175C120 192 52 240 0 305V0Z"
          fill="currentColor"
        />
        <path
          d="M536 0C504 128 402 172 252 193C126 211 56 260 0 328"
          stroke="currentColor"
          strokeWidth="2.5"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 140 440"
        fill="none"
        className="pointer-events-none absolute right-0 top-[30%] hidden w-20 text-secondary md:block lg:w-24"
      >
        <path
          d="M140 25C45 95 25 295 140 415V25Z"
          fill="currentColor"
        />
        <path
          d="M140 4C28 84 8 304 140 436"
          stroke="currentColor"
          strokeWidth="2.5"
        />
      </svg>

      {showPaws && (
        <img
          src={patasSvg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 z-20 w-36 select-none md:w-52"
        />
      )}

      <Header showUser={showUser} showNav={showNav}/>

      <main className="relative z-10 flex flex-1 flex-col items-center px-6 pb-12 pt-6 md:px-12 md:pt-10">
        {children}
      </main>

      <Footer />
    </div>
  );
}