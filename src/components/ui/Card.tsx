import type { HTMLAttributes, ReactNode } from 'react'

export interface CardProps extends HTMLAttributes<HTMLElement> {
  heading?: ReactNode
  description?: ReactNode
  action?: ReactNode
}

export function Card({
  heading,
  description,
  action,
  children,
  className = '',
  ...props
}: CardProps) {
  return (
    <section {...props} className={`gs-card ${className}`}>
      {(heading || description || action) && (
        <header className="gs-card-header">
          <div>
            {heading && <h2>{heading}</h2>}
            {description && <p className="gs-muted">{description}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}
