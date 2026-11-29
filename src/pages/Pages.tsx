import { Link } from 'react-router-dom'
export { ExecutiveOverview as Overview } from './ExecutiveOverview'
export { DemandAnalytics as Demand } from './DemandAnalytics'
export { RegionalPerformance as Regional } from './RegionalPerformance'
export { Reports } from './Reports'
export { Settings } from './Settings'
export function NotFound() {
  return (
    <section className="surface page-placeholder">
      <h2>Page unavailable</h2>
      <p>Check the address or return to the overview.</p>
      <Link to="/overview">Return to overview</Link>
    </section>
  )
}
