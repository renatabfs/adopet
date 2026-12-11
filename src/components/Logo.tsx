import logoSvg from '../assets/logo.svg';
import logoAzulSvg from '../assets/logo-azul.svg';

interface LogoProps {
  variant?: 'cream' | 'primary';
  className?: string;
}

export function Logo({ variant = 'cream', className = '' }: LogoProps) {
  const src = variant === 'cream' ? logoSvg : logoAzulSvg;

  return (
    <img
      src={src}
      alt="AdoPet"
      className={`h-8 w-auto select-none md:h-10 ${className}`}
    />
  );
}