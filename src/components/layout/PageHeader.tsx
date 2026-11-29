import { Link, useLocation } from 'react-router-dom'
import { navigation } from './navigation'

export function PageHeader() {
  const { pathname } = useLocation()
  const page = navigation.find((item) => item.path === pathname)
  return (
    <header className="page-header">
      <div className="page-heading">
        <h1 id="page-title">{page?.title ?? 'Page not found'}</h1>
        <p>{page?.description ?? 'The requested page does not exist.'}</p>
      </div>
      <Link to="/settings" className="profile-label" aria-label="Workspace preferences">
        <span className="profile-full">Demo workspace</span>
        <span className="profile-short">Workspace</span>
      </Link>
    </header>
  )
}
