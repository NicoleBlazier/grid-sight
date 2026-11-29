import type { ReactNode } from 'react'
import { CircleCheck, CircleAlert, Info } from 'lucide-react'
export interface AlertProps {
  tone?: 'info' | 'success' | 'error'
  title: string
  children?: ReactNode
  action?: ReactNode
}
export function Alert({ tone = 'info', title, children, action }: AlertProps) {
  const Icon = tone === 'success' ? CircleCheck : tone === 'error' ? CircleAlert : Info
  return (
    <div className={`gs-alert gs-alert--${tone}`}>
      <Icon size={20} aria-hidden="true" />
      <div className="gs-alert-content" role={tone === 'error' ? 'alert' : 'status'}>
        <strong>{title}</strong>
        {children && <div>{children}</div>}
      </div>
      {action}
    </div>
  )
}
