// Consistent page wrapper: width, padding and an optional heading row.
export default function Page({ title, subtitle, actions, narrow = false, children }) {
  return (
    <div className={`mx-auto w-full px-4 py-8 ${narrow ? 'max-w-3xl' : 'max-w-6xl'}`}>
      {(title || actions) && (
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            {title && <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>}
            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </div>
  )
}
