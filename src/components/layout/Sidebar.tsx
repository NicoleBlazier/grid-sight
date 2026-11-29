import { ArrowUpRight, ChevronLeft, ChevronRight, Menu, X } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useRef, useState } from 'react'
import '../../styles/mobile.css'
import { navigation } from './navigation'

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { search } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const menuRef = useRef<HTMLButtonElement>(null)
  const filters = new URLSearchParams(search)
  const shared = new URLSearchParams()
  for (const key of ['start', 'end', 'zone']) {
    const value = filters.get(key)
    if (value) shared.set(key, value)
  }
  const sharedSearch = shared.toString()

  return (
    <aside
      className={`sidebar${mobileOpen ? ' sidebar--mobile-open' : ''}`}
      id="workspace-sidebar"
      onKeyDown={(event) => {
        if (
          event.key === 'Escape' &&
          mobileOpen &&
          window.matchMedia('(max-width: 639px)').matches
        ) {
          event.stopPropagation()
          setMobileOpen(false)
          menuRef.current?.focus()
        }
      }}
    >
      <Link
        className="brand"
        to="/overview"
        onClick={() => setMobileOpen(false)}
        aria-label="GridSight home"
      >
        <span className="brand-full">
          GridSight <ArrowUpRight size={15} aria-hidden="true" />
        </span>
        <span className="brand-short" aria-hidden="true">
          G.
        </span>
      </Link>
      <button
        ref={menuRef}
        type="button"
        className="mobile-nav-toggle"
        aria-expanded={mobileOpen}
        aria-controls="workspace-navigation"
        onClick={() => setMobileOpen((value) => !value)}
      >
        {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        {mobileOpen ? 'Close menu' : 'Menu'}
      </button>
      <nav id="workspace-navigation" className="workspace-nav" aria-label="Workspace">
        <p className="nav-heading">Workspace</p>
        {navigation.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={{ pathname: path, search: path === '/settings' ? '' : sharedSearch }}
            className={({ isActive }) => `nav-item${isActive ? ' nav-item--active' : ''}`}
            aria-label={label}
            title={label}
            onClick={() => {
              if (mobileOpen && window.matchMedia('(max-width: 639px)').matches)
                menuRef.current?.focus()
              setMobileOpen(false)
            }}
            end
          >
            <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
            <span className="nav-label">{label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <div className="workspace-caption">
          <p>Utility operations</p>
          <span>Demonstration workspace</span>
        </div>
        <button
          type="button"
          className="rail-toggle"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-controls="workspace-sidebar"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight size={17} aria-hidden="true" />
          ) : (
            <ChevronLeft size={17} aria-hidden="true" />
          )}
          <span className="nav-label">Collapse sidebar</span>
        </button>
      </div>
    </aside>
  )
}
