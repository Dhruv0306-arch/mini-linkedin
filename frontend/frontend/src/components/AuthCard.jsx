import { card } from '../styles'

// Centered card used by the login and register pages.
export default function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-12">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      <div className={`${card} p-6`}>{children}</div>
      {footer && <p className="mt-5 text-center text-sm text-slate-600">{footer}</p>}
    </div>
  )
}
