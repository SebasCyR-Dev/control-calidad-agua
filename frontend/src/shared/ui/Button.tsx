import type { ButtonHTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';
import { Spinner } from './Feedback';

export type ButtonVariant = 'primary' | 'secondary' | 'subtle' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
  block?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  iconRight,
  block,
  className,
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={clsx('btn', `btn-${variant}`, `btn-${size}`, block && 'btn-block', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner size={16} /> : icon}
      {children !== undefined && children !== null && <span className="btn-label">{children}</span>}
      {!loading && iconRight}
    </button>
  );
}

interface IconButtonProps extends Omit<ButtonProps, 'children' | 'icon' | 'iconRight'> {
  /** Texto accesible (obligatorio: el botón solo tiene un icono). */
  label: string;
  children: ReactNode;
}

export function IconButton({ label, children, variant = 'ghost', size = 'md', className, ...rest }: IconButtonProps) {
  return (
    <Button variant={variant} size={size} className={clsx('btn-icon', className)} aria-label={label} title={label} {...rest}>
      {null}
      <span className="btn-icon-glyph" aria-hidden>{children}</span>
    </Button>
  );
}
