import { useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  labelColor?: 'primary' | 'gray';
  error?: string;
}

export function Input({
  label,
  labelColor = 'gray',
  type = 'text',
  error,
  className = '',
  id,
  ...props
}: InputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;

  const labelClass = labelColor === 'primary' ? 'text-primary font-semibold' : 'text-gray-dark font-medium';

  return (
    <div className="flex w-full flex-col gap-1.5">
      <label htmlFor={id} className={`text-sm md:text-base ${labelClass}`}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={inputType}
          className={`w-full rounded-md bg-gray-light px-4 py-3 text-sm text-gray-dark shadow-sm outline-none placeholder:text-gray-medium focus:ring-2 focus:ring-primary/40 ${className}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-medium hover:text-gray-dark cursor-pointer"
            aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error && <span className="text-xs text-coral">{error}</span>}
    </div>
  );
}