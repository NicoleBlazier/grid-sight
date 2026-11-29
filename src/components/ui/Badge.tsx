import type { ReactNode } from 'react'
export interface BadgeProps {
  children: ReactNode
  tone?: 'neutral' | 'accent' | 'success' | 'error'
}
export function Badge({ children, tone = 'neutral' }: BadgeProps) {
  return <span className={`gs-badge gs-badge--${tone}`}>{children}</span>
}
