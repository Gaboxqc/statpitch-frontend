import { Navigate, useLocation } from 'react-router'
import { useSession } from '../../hooks/useSession'
import RouteFallback from '../ui/RouteFallback'

/**
 * The app's pages render only for somebody signed in, as a customer or as the
 * admin. A visitor is sent to sign in and brought back to the page they asked
 * for, so a shared fixture link still lands on that fixture.
 *
 * Nothing is decided while either session is still being asked about: on a
 * cold start that is seconds, and bouncing a signed-in reader to the login page
 * in the meantime would be worse than waiting.
 */
function RequireSession({ children }: { children: React.ReactNode }) {
  const { isSignedIn, loading } = useSession()
  const location = useLocation()

  if (loading) return <RouteFallback />
  if (!isSignedIn) {
    const next = `${location.pathname}${location.search}`
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />
  }
  return <>{children}</>
}

export default RequireSession
