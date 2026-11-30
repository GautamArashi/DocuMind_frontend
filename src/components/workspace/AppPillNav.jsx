import { Link, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { LayoutGrid, User } from 'lucide-react'

const NAV_ITEMS = [
  { to: '/app', label: 'My notebooks', icon: LayoutGrid },
  { to: '/profile', label: 'Profile', icon: User },
]

export function AppPillNav() {
  const { pathname } = useLocation()
  const reduceMotion = useReducedMotion()

  return (
    <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
        const active = pathname === to
        return (
          <Link
            key={to}
            to={to}
            aria-current={active ? 'page' : undefined}
            className={`relative inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              active ? 'text-[#efeff3]' : 'text-[#a4a4b2] hover:text-[#efeff3]'
            }`}
          >
            {active && (
              <motion.span
                layoutId="app-pill-nav-active"
                transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 30 }}
                className="absolute inset-0 rounded-full bg-white/10 border border-white/10"
              />
            )}
            <Icon className="relative z-10 h-4 w-4" />
            <span className="relative z-10">{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
