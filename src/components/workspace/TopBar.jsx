import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check, Globe, Pencil, Sun } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { useWorkspace } from '../../context/WorkspaceContext'
import { AvatarMenu } from './AvatarMenu'

const LANGUAGES = [
  { id: 'auto', label: 'Auto' },
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
]

export function TopBar() {
  const { notebook, updateNotebook, language, setLanguage } = useWorkspace()
  const { theme, toggleTheme } = useTheme()

  const [editing, setEditing] = useState(false)
  const [draftTitle, setDraftTitle] = useState('')
  const [savedNotice, setSavedNotice] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    if (!editing) {
      setDraftTitle(notebook?.title || '')
    }
  }, [notebook?.title, editing])

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  const commitTitle = async () => {
    if (!editing) return
    const trimmed = draftTitle.trim().slice(0, 80)
    setEditing(false)
    if (!trimmed || trimmed === (notebook?.title || '')) {
      setDraftTitle(notebook?.title || '')
      return
    }
    const updated = await updateNotebook({ title: trimmed })
    if (updated) {
      setSavedNotice(true)
      setTimeout(() => setSavedNotice(false), 1800)
    }
  }

  return (
    <header className="glass relative z-50 mx-3 mt-3 flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 !rounded-[28px] px-3 py-2 sm:mx-4 sm:!rounded-full sm:px-5">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <Link
          to="/app"
          aria-label="Back to My notebooks"
          className="flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-2 text-[#c8c8d2] transition hover:bg-white/8 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>

        <span className="hidden h-6 w-px bg-white/10 sm:block" />

        {notebook && (
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-glow)] text-lg"
              aria-hidden="true"
            >
              {notebook.emoji || '📓'}
            </span>
            {editing ? (
              <input
                ref={inputRef}
                type="text"
                maxLength={80}
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    commitTitle()
                  } else if (e.key === 'Escape') {
                    e.preventDefault()
                    setDraftTitle(notebook.title || '')
                    setEditing(false)
                  }
                }}
                aria-label="Notebook title"
                className="min-w-0 max-w-xs flex-1 rounded-xl border border-[var(--accent)]/60 bg-black/30 px-2.5 py-1 text-sm font-semibold text-[#efeff3] outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDraftTitle(notebook.title || '')
                  setEditing(true)
                }}
                title="Click to rename notebook"
                className="group flex min-h-9 min-w-0 items-center gap-1.5 rounded-lg px-1.5 py-1 text-left transition hover:bg-white/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
              >
                <span className="truncate text-sm font-semibold text-[#efeff3]">
                  {notebook.title}
                </span>
                <Pencil className="h-3 w-3 shrink-0 text-[#a4a4b2] opacity-0 transition group-hover:opacity-100" />
              </button>
            )}
            {savedNotice && (
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] shrink-0">
                <Check className="h-3 w-3" />
                Saved
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        {/* Language segmented control */}
        <div className="flex items-center gap-1.5">
          <Globe className="hidden sm:block h-4 w-4 text-[#a4a4b2]" aria-hidden="true" />
          <div
            role="group"
            aria-label="Response language"
            className="inline-flex rounded-full border border-white/10 bg-black/15 p-0.5"
          >
            {LANGUAGES.map((lang) => {
              const active = language === lang.id
              return (
                <button
                  key={lang.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLanguage(lang.id)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer sm:px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--on-accent)] shadow-sm'
                      : 'text-[#a4a4b2] hover:text-[#efeff3]'
                  }`}
                >
                  {lang.label}
                </button>
              )
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'Lime' ? 'Violet' : 'Lime'} theme`}
          title={`${theme} theme`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#c1c1ce] transition hover:bg-white/8 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Sun className="h-4 w-4" />
        </button>

        <AvatarMenu />
      </div>
    </header>
  )
}
