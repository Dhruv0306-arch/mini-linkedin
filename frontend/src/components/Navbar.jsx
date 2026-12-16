import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { btnOutline, btnPrimary } from '../styles'
import { UserAvatar } from './ui'

const linkClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'text-brand-600' : 'text-slate-600 hover:text-slate-900'
  }`

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const menuRef = useRef(null)

  // Close the profile dropdown when clicking anywhere else.
  useEffect(() => {
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const handleLogout = () => {
    setMenuOpen(false)
    setMobileOpen(false)
    logout()
    navigate('/')
  }

  const closeMobile = () => setMobileOpen(false)

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2" onClick={closeMobile}>
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-600 text-sm font-bold text-white">
              in
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900">MiniLinked</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            <NavLink to="/jobs" end className={linkClass}>
              Jobs
            </NavLink>
            {user && (
              <>
                <NavLink to="/jobs/new" className={linkClass}>
                  Post a job
                </NavLink>
                <NavLink to="/applications" className={linkClass}>
                  My applications
                </NavLink>
              </>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 hover:bg-slate-100"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <UserAvatar name={user.full_name} />
                <span className="max-w-[10rem] truncate text-sm font-medium text-slate-700">
                  {user.full_name}
                </span>
              </button>
              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-lg"
                >
                  <div className="border-b border-slate-100 px-3 pb-2 pt-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{user.full_name}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                  <Link
                    to="/applications"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="mt-1 block rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                  >
                    My applications
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="block w-full rounded-md px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className={btnOutline}>
                Sign in
              </Link>
              <Link to="/register" className={btnPrimary}>
                Join now
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-md p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
            {mobileOpen ? (
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-4 pt-2 md:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            <NavLink to="/jobs" end className={linkClass} onClick={closeMobile}>
              Jobs
            </NavLink>
            {user && (
              <>
                <NavLink to="/jobs/new" className={linkClass} onClick={closeMobile}>
                  Post a job
                </NavLink>
                <NavLink to="/applications" className={linkClass} onClick={closeMobile}>
                  My applications
                </NavLink>
              </>
            )}
          </nav>
          <div className="mt-3 border-t border-slate-100 pt-3">
            {user ? (
              <div className="flex items-center justify-between">
                <div className="flex min-w-0 items-center gap-2">
                  <UserAvatar name={user.full_name} />
                  <span className="truncate text-sm font-medium text-slate-700">{user.full_name}</span>
                </div>
                <button type="button" onClick={handleLogout} className="text-sm font-medium text-brand-600">
                  Sign out
                </button>
              </div>
            ) : (
              <div className="flex gap-3">
                <Link to="/login" className={`${btnOutline} flex-1`} onClick={closeMobile}>
                  Sign in
                </Link>
                <Link to="/register" className={`${btnPrimary} flex-1`} onClick={closeMobile}>
                  Join now
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
