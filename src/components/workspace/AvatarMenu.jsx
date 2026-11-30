import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { BookOpen, LogOut, Sun, User } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'

function getInitials(user) {
  const base = (user?.name || user?.username || user?.email || 'U').trim()
  const parts = base.split(/\s+/)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return base.slice(0, 2).toUpperCase()
}

export function AvatarMenu() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { pathname } = useLocation()

  const [menuOpen, setMenuOpen] = useState(false)
  const [avatarFailed, setAvatarFailed] = useState(false)
  const [menuPos, setMenuPos] = useState({ top: 64, right: 16 })

  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  useEffect(() => {
    setAvatarFailed(false)
  }, [user?.avatar_url])

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  const updateMenuPosition = useCallback(() => {
    const btn = triggerRef.current
    if (!btn) return
    const rect = btn.getBoundingClientRect()
    const rightOffset = Math.max(8, window.innerWidth - rect.right)
    const topOffset = Math.min(rect.bottom + 8, Math.max(8, window.innerHeight - 190))
    setMenuPos({ top: topOffset, right: rightOffset })
  }, [])

  useLayoutEffect(() => {
    if (!menuOpen) return undefined
    updateMenuPosition()
    window.addEventListener('resize', updateMenuPosition)
    window.addEventListener('scroll', updateMenuPosition, true)
    return () => {
      window.removeEventListener('resize', updateMenuPosition)
      window.removeEventListener('scroll', updateMenuPosition, true)
    }
  }, [menuOpen, updateMenuPosition])

  const closeMenu = useCallback((returnFocus = false) => {
    setMenuOpen(false)
    if (returnFocus) {
      requestAnimationFrame(() => {
        triggerRef.current?.focus()
      })
    }
  }, [])

  useEffect(() => {
    if (!menuOpen) return undefined

    requestAnimationFrame(() => {
      const firstItem = menuRef.current?.querySelector('[role="menuitem"]')
      firstItem?.focus()
    })

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closeMenu(true)
        return
      }
      if (e.key === 'Tab') {
        closeMenu(false)
        return
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
        const items = Array.from(menuRef.current?.querySelectorAll('[role="menuitem"]') || [])
        if (items.length === 0) return
        e.preventDefault()
        const currentIdx = items.indexOf(document.activeElement)
        let nextIdx = 0
        if (e.key === 'ArrowDown') {
          nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % items.length
        } else if (e.key === 'ArrowUp') {
          nextIdx = currentIdx < 0 ? items.length - 1 : (currentIdx - 1 + items.length) % items.length
        } else if (e.key === 'End') {
          nextIdx = items.length - 1
        }
        items[nextIdx]?.focus()
      }
    }

    const handlePointerDown = (e) => {
      const target = e.target
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return
      }
      closeMenu(false)
    }

    document.addEventListener('keydown', handleKey)
    document.addEventListener('mousedown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.removeEventListener('mousedown', handlePointerDown)
    }
  }, [menuOpen, closeMenu])

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label="Account menu"
        className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-gradient-to-br from-violet-500 to-indigo-500 text-xs font-semibold text-white shadow-md shadow-violet-500/25 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
      >
        {user?.avatar_url && !avatarFailed ? (
          <img
            src={user.avatar_url}
            alt={user.name || user.username}
            onError={() => setAvatarFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          getInitials(user)
        )}
      </button>

      {menuOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label="Account menu"
            style={{ top: `${menuPos.top}px`, right: `${menuPos.right}px` }}
            className="glass-strong fixed z-[60] w-52 max-w-[calc(100vw-16px)] p-1.5"
          >
            <div className="border-b border-white/10 px-3 py-2">
              <p className="truncate text-xs font-semibold text-[#f4f2ff]">
                {user?.name || user?.username}
              </p>
              <p className="truncate text-[11px] text-[#a9a3c9]">{user?.email}</p>
            </div>
            <Link
              to="/app"
              role="menuitem"
              onClick={() => closeMenu(false)}
              className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#f4f2ff] hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#c4b5fd]" />
              My notebooks
            </Link>
            <Link
              to="/profile"
              role="menuitem"
              onClick={() => closeMenu(false)}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#f4f2ff] hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none"
            >
              <User className="h-3.5 w-3.5 text-[var(--accent)]" />
              Profile
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                toggleTheme()
                closeMenu(false)
              }}
              className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs text-[#f4f2ff] hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Sun className="h-3.5 w-3.5 text-[var(--accent)]" />
                Theme
              </span>
              <span className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-[#a4a4b2]">
                {theme}
              </span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                closeMenu(false)
                logout()
              }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-rose-200 hover:bg-rose-500/15 focus-visible:bg-rose-500/15 focus-visible:outline-none cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 text-rose-300" />
              Log out
            </button>
          </div>,
          document.body
        )}
    </div>
  )
}
