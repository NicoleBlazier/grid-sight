import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { LoaderCircle } from 'lucide-react'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'text'
  loading?: boolean
  loadingLabel?: ReactNode
}

export function Button({
  variant = 'primary',
  loading = false,
  loadingLabel = 'Loading…',
  disabled,
  children,
  className = '',
  type = 'button',
  onClick,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`gs-button gs-button--${variant} ${className}`}
      disabled={disabled}
      aria-disabled={loading || disabled || undefined}
      aria-busy={loading || undefined}
      onClick={(event) => {
        if (loading) {
          event.preventDefault()
          return
        }
        onClick?.(event)
      }}
    >
      {loading && <LoaderCircle className="gs-spinner" size={18} aria-hidden="true" />}
      {loading ? loadingLabel : children}
    </button>
  )
}
