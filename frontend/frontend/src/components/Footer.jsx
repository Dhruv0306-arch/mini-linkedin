const YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row">
        <p>© {YEAR} MiniLinked · a learning project</p>
        <p>React · Tailwind · FastAPI · PostgreSQL</p>
      </div>
    </footer>
  )
}
