import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
export interface DrawerProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  eyebrow?: string
}
export function Drawer({
  open,
  title,
  onClose,
  children,
  eyebrow = 'Weather zone detail',
}: DrawerProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const previous = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open) {
      previous.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      if (!dialog.open) dialog.showModal()
      dialog.querySelector<HTMLButtonElement>('button')?.focus()
      const overflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        if (dialog.open) dialog.close()
        document.body.style.overflow = overflow
        previous.current?.focus()
      }
    }
  }, [open])
  return (
    <dialog
      ref={ref}
      className="gs-drawer"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <div className="gs-drawer-header">
        <div>
          <small className="gs-drawer-eyebrow">{eyebrow}</small>
          <h2 id={titleId}>{title}</h2>
        </div>
        <button type="button" className="gs-drawer-close" onClick={onClose}>
          Close <span aria-hidden="true">×</span>
        </button>
      </div>
      {children}
    </dialog>
  )
}
