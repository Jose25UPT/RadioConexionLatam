import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'gold' | 'outline' | 'ghost';
type Size = 'md' | 'lg';

const VARIANTS: Record<Variant, string> = {
  primary: 'btn-primary',
  gold: 'btn-gold',
  outline: 'btn-outline',
  ghost: 'btn-ghost',
};

const SIZES: Record<Size, string> = {
  md: 'btn-md',
  lg: 'btn-lg',
};

export function buttonClasses(variant: Variant = 'primary', size: Size = 'md', extra = '') {
  return ['btn', SIZES[size], VARIANTS[variant], extra].filter(Boolean).join(' ');
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  leading?: ReactNode;
  trailing?: ReactNode;
}

export default function Button({
  variant = 'primary',
  size = 'md',
  leading,
  trailing,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button className={buttonClasses(variant, size, className)} {...rest}>
      {leading}
      {children}
      {trailing}
    </button>
  );
}
