import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { PageSpinner } from './ui'

// Wrap a page in this to require login. Visitors are sent to /login and
// returned to the page they wanted afterwards.
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <PageSpinner />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}
