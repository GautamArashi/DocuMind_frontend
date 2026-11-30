import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  BookOpen,
  ChevronRight,
  ExternalLink,
  Layers,
  LayoutGrid,
  List,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react'
import {
  Badge,
  Button,
  CountUp,
  EmptyState,
  GlassCard,
  IconButton,
  Input,
  MagneticButton,
  Modal,
  Skeleton,
  StaggeredWords,
  TiltCard,
  useToast,
} from '../components/ui'
import { AppPillNav } from '../components/workspace/AppPillNav'
import { AvatarMenu } from '../components/workspace/AvatarMenu'
import { Hero3D } from '../components/workspace/Hero3D'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { del, get, patch, post } from '../lib/api'

const VIEW_KEY = 'documind_notebooks_view'
const EMOJI_CHOICES = ['📓', '📘', '📗', '📕', '📙', '🧠', '✨', '🔬', '💡', '📚', '📝', '🎯']

const KIND_CHIP_TONES = {
  pdf: 'danger',
  docx: 'violet',
  pptx: 'warning',
  xlsx: 'success',
  csv: 'success',
  text: 'neutral',
  html: 'violet',
}

function formatMetaDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function getFirstName(user) {
  const base = (user?.name || user?.username || 'there').trim()
  return base.split(/\s+/)[0] || 'there'
}

function NotebookCardMenu({ notebook, onOpen, onRename, onDelete }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, right: 16 })
  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  const updatePos = useCallback(() => {
    const btn = triggerRef.current
    if (!btn) return
    const rect = btn.getBoundingClientRect()
    setPos({
      top: Math.min(rect.bottom + 6, Math.max(8, window.innerHeight - 150)),
      right: Math.max(8, window.innerWidth - rect.right),
    })
  }, [])

  useLayoutEffect(() => {
    if (!open) return undefined
    updatePos()
    window.addEventListener('resize', updatePos)
    window.addEventListener('scroll', updatePos, true)
    return () => {
      window.removeEventListener('resize', updatePos)
      window.removeEventListener('scroll', updatePos, true)
    }
  }, [open, updatePos])

  useEffect(() => {
    if (!open) return undefined

    requestAnimationFrame(() => {
      menuRef.current?.querySelector('[role="menuitem"]')?.focus()
    })

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        setOpen(false)
        requestAnimationFrame(() => triggerRef.current?.focus())
        return
      }
      if (e.key === 'Tab') {
        setOpen(false)
        return
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const items = Array.from(menuRef.current?.querySelectorAll('[role="menuitem"]') || [])
        if (!items.length) return
        e.preventDefault()
        const idx = items.indexOf(document.activeElement)
        const next =
          e.key === 'ArrowDown'
            ? (idx + 1) % items.length
            : (idx - 1 + items.length) % items.length
        items[next]?.focus()
      }
    }

    const onClickOutside = (e) => {
      if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return
      setOpen(false)
    }

    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClickOutside)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClickOutside)
    }
  }, [open])

  return (
    <>
      <IconButton
        ref={triggerRef}
        aria-label={`Actions for ${notebook.title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setOpen((p) => !p)
        }}
        className="h-9 w-9 shrink-0 border-transparent bg-transparent hover:bg-white/10"
      >
        <MoreVertical className="h-4 w-4" />
      </IconButton>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={`Actions for ${notebook.title}`}
            style={{ top: `${pos.top}px`, right: `${pos.right}px` }}
            className="glass-strong fixed z-[60] w-44 max-w-[calc(100vw-16px)] p-1.5"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onOpen(notebook)
              }}
              className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#f4f2ff] hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[var(--accent)]" />
              Open
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onRename(notebook)
              }}
              className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#f4f2ff] hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5 text-[var(--accent)]" />
              Rename
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onDelete(notebook)
              }}
              className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#ffa1b6] hover:bg-[#ff6b8a]/15 focus-visible:bg-[#ff6b8a]/15 focus-visible:outline-none cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5 text-[#ffa1b6]" />
              Delete
            </button>
          </div>,
          document.body
        )}
    </>
  )
}

export function NotebooksHomePage() {
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const toast = useToast()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()

  const [notebooks, setNotebooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('recent') // 'recent' | 'title' | 'created'
  const [view, setView] = useState(() => {
    const saved = localStorage.getItem(VIEW_KEY)
    return saved === 'list' ? 'list' : 'grid'
  })

  const [creating, setCreating] = useState(false)
  const [renameTarget, setRenameTarget] = useState(null)
  const [renameTitle, setRenameTitle] = useState('')
  const [renameEmoji, setRenameEmoji] = useState('📓')
  const [renameError, setRenameError] = useState('')
  const [renaming, setRenaming] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadNotebooks = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const list = await get('/api/notebooks')
      setNotebooks(Array.isArray(list) ? list : [])
    } catch (err) {
      setLoadError(err?.message || 'Could not load notebooks.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadNotebooks()
  }, [loadNotebooks])

  const handleSetView = (next) => {
    setView(next)
    localStorage.setItem(VIEW_KEY, next)
  }

  const handleCreate = async () => {
    if (creating) return
    setCreating(true)
    try {
      const created = await post('/api/notebooks', {})
      navigate(`/notebook/${created.id}?addSources=1`)
    } catch (err) {
      toast.error(err?.message || 'Could not create notebook.')
    } finally {
      setCreating(false)
    }
  }

  const handlePickUpLatest = () => {
    if (notebooks.length > 0) {
      navigate(`/notebook/${notebooks[0].id}`)
    } else {
      handleCreate()
    }
  }

  const openRenameModal = (nb) => {
    setRenameTarget(nb)
    setRenameTitle(nb.title || '')
    setRenameEmoji(nb.emoji || '📓')
    setRenameError('')
  }

  const handleSaveRename = async (e) => {
    e.preventDefault()
    if (!renameTarget || renaming) return
    const trimmed = renameTitle.trim()
    if (!trimmed || trimmed.length > 80) {
      setRenameError('Title must be between 1 and 80 characters.')
      return
    }

    const targetId = renameTarget.id
    const prevSnapshot = notebooks
    setNotebooks((prev) =>
      prev.map((n) => (n.id === targetId ? { ...n, title: trimmed, emoji: renameEmoji } : n))
    )
    setRenameTarget(null)
    setRenaming(true)

    try {
      const updated = await patch(`/api/notebooks/${targetId}`, {
        title: trimmed,
        emoji: renameEmoji,
      })
      setNotebooks((prev) => prev.map((n) => (n.id === targetId ? updated : n)))
      toast.success('Notebook updated.')
    } catch (err) {
      setNotebooks(prevSnapshot)
      toast.error(err?.message || 'Could not rename notebook.')
    } finally {
      setRenaming(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    const targetId = deleteTarget.id
    try {
      await del(`/api/notebooks/${targetId}`)
      setNotebooks((prev) => prev.filter((n) => n.id !== targetId))
      setDeleteTarget(null)
      toast.success('Notebook deleted.')
    } catch (err) {
      toast.error(err?.message || 'Could not delete notebook.')
    } finally {
      setDeleting(false)
    }
  }

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = q
      ? notebooks.filter((nb) => {
          if ((nb.title || '').toLowerCase().includes(q)) return true
          const previews = Array.isArray(nb.preview_sources) ? nb.preview_sources : []
          return previews.some((s) => s.toLowerCase().includes(q))
        })
      : notebooks

    const copy = [...filtered]
    if (sortBy === 'title') {
      copy.sort((a, b) => (a.title || '').localeCompare(b.title || ''))
    } else if (sortBy === 'created') {
      copy.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    } else {
      copy.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    }
    return copy
  }, [notebooks, search, sortBy])

  const greetingText = `Welcome back, ${getFirstName(user)}`

  return (
    <div className="mx-auto min-h-screen max-w-[1600px] px-4 py-5 pb-24 md:px-8 lg:px-12">
      {/* Pill Top Navigation */}
      <header className="glass relative z-50 flex min-h-20 flex-wrap items-center justify-between gap-2 !rounded-[32px] px-4 py-3 md:!rounded-full md:px-6">
        <Link
          to="/app"
          aria-label="DocuMind AI home"
          className="flex min-h-11 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--on-accent)]">
            <BookOpen className="h-5 w-5" />
          </span>
          <span className="text-xl font-semibold tracking-tight text-[#efeff3]">
            DocuMind <span className="text-[var(--accent)]">AI</span>
          </span>
        </Link>

        <AppPillNav />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'Lime' ? 'Violet' : 'Lime'} theme`}
            title={`${theme} theme`}
            className="inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-slate-300 transition hover:bg-white/5 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Sun className="h-5 w-5" />
          </button>
          <AvatarMenu />
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1240px] pt-10 md:pt-12">
        {/* Greeting + Magnetic New Notebook */}
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="mb-3 flex items-center gap-2 text-sm text-[#b8bbc1]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              A little curiosity. A lot of possibility.
            </motion.div>
            <h1 className="text-[30px] font-medium leading-tight tracking-[-1px] text-[#efeff3] md:text-[38px]">
              <StaggeredWords text={greetingText} />
              <span className="ml-2 text-[26px] text-[var(--accent)]">✦</span>
            </h1>
            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.16 }}
              className="mt-3 text-[15px] text-[#a4a4b2]"
            >
              Your next big idea starts with a little understanding.
            </motion.p>
          </div>

          <MagneticButton onClick={handleCreate} disabled={creating}>
            <Plus className="h-4 w-4" />
            New notebook
          </MagneticButton>
        </div>

        {/* Hero Card with 3D Scene */}
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.22 }}
          className="glass relative mt-9 overflow-hidden !rounded-[28px] px-6 py-7 md:px-8 md:py-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-28 h-80 w-80 rounded-full bg-[var(--accent)] opacity-[0.07] blur-3xl"
          />
          <div className="relative flex flex-col items-center justify-between gap-6 lg:flex-row">
            <div className="max-w-xl">
              <div className="mb-3 flex items-center gap-2 text-xs font-medium tracking-[1.8px] text-[var(--accent)]">
                <Sparkles className="h-4 w-4" />
                LESS OVERWHELM. MORE AHA.
              </div>
              <h2 className="text-2xl font-medium leading-snug tracking-[-.6px] text-[#efeff3] md:text-[30px]">
                Don&apos;t just read documents.
                <br />
                <span className="text-[var(--accent)]">Understand them.</span>
              </h2>
              <p className="mt-3 max-w-md text-sm leading-6 text-[#b2b2bf]">
                Turn your notes into knowledge. Ask questions, connect ideas, and make every study session count.
              </p>
              <button
                type="button"
                onClick={handlePickUpLatest}
                className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-white transition hover:text-[var(--accent)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-xl px-1"
              >
                {notebooks.length > 0 ? 'Pick up where you left off' : 'Create your first notebook'}
                <ChevronRight className="h-4 w-4 text-[var(--accent)]" />
              </button>
            </div>

            <Hero3D onClick={handlePickUpLatest} />
          </div>
        </motion.section>

        {/* Section Header: Recent notebooks + Search + Sort + Grid/List */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.3 }}
          className="mb-6 mt-10 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-medium tracking-tight text-[#efeff3]">Recent notebooks</h2>
            <span className="flex h-6 min-w-6 items-center justify-center rounded-full border border-white/10 bg-white/5 px-2 text-xs text-[#c2c2cc]">
              <CountUp value={notebooks.length} />
            </span>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
            <label className="relative min-w-0 flex-1 sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a4a4b2]" />
              <input
                type="search"
                className="min-h-10 w-full rounded-full border border-white/10 bg-black/20 pl-9 pr-3 text-sm text-[#efeff3] outline-none placeholder:text-[#a4a4b2]/70 focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]"
                placeholder="Search notebooks"
                aria-label="Search notebooks"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>

            <label htmlFor="sort-notebooks" className="sr-only">
              Sort notebooks
            </label>
            <select
              id="sort-notebooks"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="min-h-10 rounded-xl border border-white/10 bg-[#191a22] px-3 text-xs font-medium text-[#efeff3] outline-none focus:border-[var(--accent)] cursor-pointer"
            >
              <option value="recent">Recent activity</option>
              <option value="title">Title A-Z</option>
              <option value="created">Created date</option>
            </select>

            <div
              role="group"
              aria-label="View mode"
              className="flex rounded-xl border border-white/10 bg-white/[0.025] p-1"
            >
              <button
                type="button"
                onClick={() => handleSetView('grid')}
                aria-label="Grid view"
                aria-pressed={view === 'grid'}
                className={`min-h-8 rounded-lg px-2.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  view === 'grid' ? 'bg-white/10 text-white' : 'text-[#a4a4b2] hover:text-[#efeff3]'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleSetView('list')}
                aria-label="List view"
                aria-pressed={view === 'list'}
                className={`min-h-8 rounded-lg px-2.5 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  view === 'list' ? 'bg-white/10 text-white' : 'text-[#a4a4b2] hover:text-[#efeff3]'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* States */}
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[224px] w-full rounded-[24px]" />
            ))}
          </div>
        ) : loadError ? (
          <GlassCard className="flex flex-col items-center justify-center gap-3 p-10 text-center">
            <motion.div
              animate={reduceMotion ? undefined : { y: [0, -5, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            >
              <AlertCircle className="h-8 w-8 text-[#ffa1b6]" />
            </motion.div>
            <p className="text-sm text-[#efeff3]">{loadError}</p>
            <Button variant="secondary" size="sm" onClick={loadNotebooks}>
              Retry
            </Button>
          </GlassCard>
        ) : notebooks.length === 0 ? (
          <EmptyState
            icon={
              <motion.span
                animate={reduceMotion ? undefined : { y: [0, -5, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className="inline-flex"
              >
                <BookOpen className="h-6 w-6" />
              </motion.span>
            }
            title="No notebooks yet"
            description="Create a notebook to organize your documents, ask questions with citations, and generate quizzes or study guides."
            action={
              <MagneticButton onClick={handleCreate} disabled={creating}>
                <Plus className="h-5 w-5" />
                Create your first notebook
              </MagneticButton>
            }
            className="py-16"
          />
        ) : filteredAndSorted.length === 0 ? (
          <EmptyState
            icon={
              <motion.span
                animate={reduceMotion ? undefined : { y: [0, -4, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className="inline-flex"
              >
                <Search className="h-6 w-6" />
              </motion.span>
            }
            title="No notebooks match your search"
            description={`No notebooks or sources matched "${search}".`}
            action={
              <Button variant="secondary" size="sm" onClick={() => setSearch('')}>
                Clear search
              </Button>
            }
            className="py-14"
          />
        ) : (
          <motion.div
            layout={!reduceMotion}
            className={
              view === 'list'
                ? 'flex flex-col gap-3'
                : 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'
            }
          >
            {/* Create new notebook dashed tile */}
            {!search && (
              <motion.button
                layout={!reduceMotion}
                type="button"
                onClick={handleCreate}
                disabled={creating}
                className={`group flex items-center justify-center rounded-[24px] border border-dashed border-white/20 bg-white/[0.015] text-center transition duration-200 hover:border-[var(--accent)] hover:bg-[var(--accent-glow)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:opacity-60 ${
                  view === 'list' ? 'min-h-24 flex-row gap-4 px-5 py-4' : 'min-h-[224px] flex-col p-6'
                }`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/[0.035] text-[var(--accent)] transition-transform duration-300 group-hover:rotate-90 group-hover:scale-110">
                  <Plus className="h-5 w-5" />
                </span>
                <span className={view === 'list' ? 'text-left' : 'mt-4'}>
                  <span className="block text-[15px] font-medium text-[#efeff3]">
                    Create new notebook
                  </span>
                  <span className="mt-1 block text-xs text-[#a4a4b2]">
                    A fresh space for your next big idea
                  </span>
                </span>
              </motion.button>
            )}

            <AnimatePresence mode="popLayout">
              {filteredAndSorted.map((nb, idx) => {
                const count = nb.source_count ?? 0
                const metaDate = formatMetaDate(nb.updated_at || nb.created_at)
                return (
                  <motion.div
                    key={nb.id}
                    layout={!reduceMotion}
                    initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.97 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.1 }}
                    exit={reduceMotion ? undefined : { opacity: 0, scale: 0.94 }}
                    transition={{
                      duration: 0.24,
                      delay: reduceMotion ? 0 : Math.min(idx * 0.04, 0.24),
                    }}
                  >
                    <TiltCard
                      className={`glass group h-full transition-shadow duration-300 hover:border-white/25 hover:shadow-[0_18px_40px_-14px_var(--accent-glow)] ${
                        view === 'list'
                          ? 'flex min-h-24 items-center gap-4 px-5 py-4'
                          : 'flex min-h-[224px] flex-col justify-between p-5'
                      }`}
                    >
                      {view === 'list' ? (
                        <>
                          <Link
                            to={`/notebook/${nb.id}`}
                            className="flex min-w-0 flex-1 items-center gap-4 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                          >
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-glow)] text-xl transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6">
                              {nb.emoji || '📓'}
                            </span>
                            <div className="min-w-0 flex-1">
                              <h3 className="truncate text-base font-medium text-[#efeff3]">
                                {nb.title}
                              </h3>
                              <p className="mt-0.5 text-xs text-[#a4a4b2]">
                                {metaDate} &middot; <CountUp value={count} />{' '}
                                {count === 1 ? 'source' : 'sources'}
                              </p>
                            </div>
                            <div className="hidden md:flex items-center gap-1.5 shrink-0">
                              {(nb.source_kinds || []).map((k) => (
                                <Badge key={k} tone={KIND_CHIP_TONES[k] || 'neutral'}>
                                  {k.toUpperCase()}
                                </Badge>
                              ))}
                            </div>
                          </Link>
                          <NotebookCardMenu
                            notebook={nb}
                            onOpen={(item) => navigate(`/notebook/${item.id}`)}
                            onRename={openRenameModal}
                            onDelete={setDeleteTarget}
                          />
                        </>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/notebook/${nb.id}`}
                              aria-label={`Open ${nb.title}`}
                              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-glow)] text-2xl transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                            >
                              {nb.emoji || '📓'}
                            </Link>
                            <NotebookCardMenu
                              notebook={nb}
                              onOpen={(item) => navigate(`/notebook/${item.id}`)}
                              onRename={openRenameModal}
                              onDelete={setDeleteTarget}
                            />
                          </div>

                          <Link
                            to={`/notebook/${nb.id}`}
                            className="mt-4 flex flex-1 flex-col justify-between gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                          >
                            <div>
                              <h3 className="line-clamp-2 text-[17px] font-medium leading-snug text-[#efeff3] group-hover:text-white">
                                {nb.title}
                              </h3>
                              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#a4a4b2]">
                                <Layers className="h-3.5 w-3.5 shrink-0" />
                                <span>
                                  {metaDate} &middot; <CountUp value={count} />{' '}
                                  {count === 1 ? 'source' : 'sources'}
                                </span>
                              </p>
                            </div>

                            {Array.isArray(nb.source_kinds) && nb.source_kinds.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {nb.source_kinds.map((k) => (
                                  <Badge key={k} tone={KIND_CHIP_TONES[k] || 'neutral'}>
                                    {k.toUpperCase()}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </Link>
                        </>
                      )}
                    </TiltCard>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </main>

      {/* Mobile floating "+" button with gentle pulse */}
      <button
        type="button"
        onClick={handleCreate}
        disabled={creating}
        aria-label="New notebook"
        className="motion-safe:animate-pulse fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_6px_28px_var(--accent-glow)] sm:hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Rename Modal */}
      <Modal
        open={Boolean(renameTarget)}
        onClose={() => !renaming && setRenameTarget(null)}
        title="Rename notebook"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveRename} className="space-y-4">
          <Input
            label="Title"
            value={renameTitle}
            maxLength={80}
            onChange={(e) => {
              setRenameTitle(e.target.value)
              if (renameError) setRenameError('')
            }}
            error={renameError}
            placeholder="Notebook title"
          />

          <div>
            <p className="mb-2 text-xs font-medium text-[#c8c8d5]">Emoji</p>
            <div className="grid grid-cols-6 gap-2">
              {EMOJI_CHOICES.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setRenameEmoji(em)}
                  aria-pressed={renameEmoji === em}
                  className={`flex h-11 items-center justify-center rounded-xl border text-lg transition cursor-pointer ${
                    renameEmoji === em
                      ? 'border-[var(--accent)] bg-[var(--accent-glow)]'
                      : 'border-white/10 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setRenameTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={renaming}>
              Save
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete notebook?"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-[#a4a4b2]">
            Are you sure you want to delete{' '}
            <span className="font-semibold text-[#efeff3]">{deleteTarget?.title}</span>?{' '}
            {deleteTarget?.source_count ?? 0}{' '}
            {(deleteTarget?.source_count ?? 0) === 1 ? 'source' : 'sources'},{' '}
            {deleteTarget?.output_count ?? 0}{' '}
            {(deleteTarget?.output_count ?? 0) === 1 ? 'output' : 'outputs'} and the chat history
            will be permanently deleted.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={deleting}
              onClick={handleConfirmDelete}
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
