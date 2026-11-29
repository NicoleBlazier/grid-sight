import { lazy, Suspense } from 'react'
import { Link, BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppShell } from './components/layout/AppShell'
import './styles/layout.css'

const Overview = lazy(() =>
  import('./pages/ExecutiveOverview').then((m) => ({ default: m.ExecutiveOverview })),
)
const Demand = lazy(() =>
  import('./pages/DemandAnalytics').then((m) => ({ default: m.DemandAnalytics })),
)
const Regional = lazy(() =>
  import('./pages/RegionalPerformance').then((m) => ({ default: m.RegionalPerformance })),
)
const Reports = lazy(() => import('./pages/Reports').then((m) => ({ default: m.Reports })))
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })))

function NotFound() {
  return (
    <section className="surface page-placeholder">
      <h2>Page unavailable</h2>
      <p>Check the address or return to the overview.</p>
      <Link to="/overview">Return to overview</Link>
    </section>
  )
}

const queryClient = new QueryClient()

function HomeRedirect() {
  const { search } = useLocation()
  const incoming = new URLSearchParams(search)
  const filters = new URLSearchParams()
  for (const key of ['start', 'end', 'zone']) {
    const value = incoming.get(key)
    if (value) filters.set(key, value)
  }
  return <Navigate replace to={{ pathname: '/overview', search: filters.toString() }} />
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<HomeRedirect />} />
            <Route
              path="overview"
              element={
                <Suspense
                  fallback={
                    <p className="text-muted" role="status">
                      Loading page…
                    </p>
                  }
                >
                  <Overview />
                </Suspense>
              }
            />
            <Route
              path="demand"
              element={
                <Suspense
                  fallback={
                    <p className="text-muted" role="status">
                      Loading page…
                    </p>
                  }
                >
                  <Demand />
                </Suspense>
              }
            />
            <Route
              path="regional"
              element={
                <Suspense
                  fallback={
                    <p className="text-muted" role="status">
                      Loading page…
                    </p>
                  }
                >
                  <Regional />
                </Suspense>
              }
            />
            <Route
              path="reports"
              element={
                <Suspense
                  fallback={
                    <p className="text-muted" role="status">
                      Loading page…
                    </p>
                  }
                >
                  <Reports />
                </Suspense>
              }
            />
            <Route
              path="settings"
              element={
                <Suspense
                  fallback={
                    <p className="text-muted" role="status">
                      Loading page…
                    </p>
                  }
                >
                  <Settings />
                </Suspense>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
