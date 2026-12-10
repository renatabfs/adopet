interface LogoProps {
    variant?: 'cream' | 'primary';
    className?: string;
  }
  
  export function Logo({ variant = 'cream', className = '' }: LogoProps) {
    const colorClass = variant === 'cream' ? 'text-cream' : 'text-primary';
  
    return (
      <span className={`font-bold tracking-tight select-none ${colorClass} ${className}`}>
        adopet
      </span>
    );
  }