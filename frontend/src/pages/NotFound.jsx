import { Link } from 'react-router-dom'
import Page from '../components/Page'
import { useTitle } from '../lib/useTitle'
import { btnPrimary } from '../styles'

export default function NotFound() {
  useTitle('Page not found')
  return (
    <Page narrow>
      <div className="py-16 text-center">
        <p className="text-5xl font-bold text-brand-600">404</p>
        <h1 className="mt-3 text-xl font-semibold text-slate-900">This page doesn't exist</h1>
        <p className="mt-1 text-sm text-slate-500">The link may be broken, or the page may have moved.</p>
        <Link to="/" className={`${btnPrimary} mt-6`}>
          Go home
        </Link>
      </div>
    </Page>
  )
}
