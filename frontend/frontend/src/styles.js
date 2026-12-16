// Shared Tailwind class strings so every page looks consistent.

export const card = 'rounded-xl border border-slate-200 bg-white shadow-sm'

export const input =
  'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 ' +
  'placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 ' +
  'disabled:bg-slate-100 disabled:text-slate-500'

export const label = 'mb-1 block text-sm font-medium text-slate-700'

const btnBase =
  'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-semibold ' +
  'transition-colors disabled:cursor-not-allowed disabled:opacity-60'

export const btnPrimary = `${btnBase} bg-brand-600 text-white hover:bg-brand-700`
export const btnOutline = `${btnBase} border border-brand-600 text-brand-600 hover:bg-brand-50`
export const btnGhost = `${btnBase} text-slate-600 hover:bg-slate-100`
export const btnDanger = `${btnBase} bg-red-600 text-white hover:bg-red-700`
export const btnDangerOutline = `${btnBase} border border-red-300 text-red-600 hover:bg-red-50`
