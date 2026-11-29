import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { PageHeader } from './PageHeader'
import { readPreferences } from '../../data/workspacePreferences'
import { navigation } from './navigation'

export function AppShell() {
  const [collapsed, setCollapsed] = useState(() => readPreferences().collapsed)
  const mainRef = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const previousPath = useRef(pathname)

  useEffect(() => {
    const page = navigation.find((item) => item.path === pathname)
    document.title = `${page?.title ?? 'Page not found'} | GridSight`
    if (previousPath.current !== pathname) {
      mainRef.current?.focus()
      window.scrollTo(0, 0)
      previousPath.current = pathname
    }
  }, [pathname])

  return (
    <div className={`app-shell${collapsed ? ' app-shell--collapsed' : ''}`}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault()
          mainRef.current?.focus()
          mainRef.current?.scrollIntoView({ block: 'start' })
        }}
      >
        Skip to main content
      </a>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
      <main
        className="workspace-main"
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        aria-labelledby="page-title"
      >
        <PageHeader />
        <div className="data-banner">
          <strong>Portfolio demonstration</strong>
          <span>ERCOT and EIA data integration • Not for operational use.</span>
        </div>
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
