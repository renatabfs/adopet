import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
}

export function Button({ children, className = '', ...props }: ButtonProps) {
  return (
    <button
      className={`w-full max-w-[180px] md:max-w-[200px] rounded-md bg-coral px-6 py-2.5 text-center font-semibold text-white shadow-sm transition-colors hover:bg-coral-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}