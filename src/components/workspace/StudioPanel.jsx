import { useState } from 'react'
import {
  FileText,
  GitCompare,
  HelpCircle,
  ListChecks,
  NotebookPen,
  PanelRightClose,
  PanelRightOpen,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { Badge, Button, EmptyState, IconButton, Modal, Skeleton, Spinner } from '../ui'
import { useWorkspace } from '../../context/WorkspaceContext'
import { CreateOutputModal } from './CreateOutputModal'
import { CreateQuizModal } from './CreateQuizModal'
import { DocumentViewerModal } from './DocumentViewerModal'
import { QuizPlayerModal } from './QuizPlayerModal'

const STUDIO_TILES = [
  {
    kind: 'quiz',
    label: 'Quiz',
    subtitle: 'Test knowledge',
    minSources: 1,
    maxSources: 10,
    icon: HelpCircle,
    iconBox: 'border-violet-400/30 bg-violet-500/20 text-[#c4b5fd]',
    activeBorder: 'border-violet-400/35 bg-violet-500/12 hover:border-violet-400/60 hover:bg-violet-500/20',
  },
  {
    kind: 'summary',
    label: 'Summary',
    subtitle: 'Concise overview',
    minSources: 1,
    maxSources: 5,
    icon: FileText,
    iconBox: 'border-indigo-400/30 bg-indigo-500/20 text-indigo-300',
    activeBorder: 'border-indigo-400/35 bg-indigo-500/12 hover:border-indigo-400/60 hover:bg-indigo-500/20',
  },
  {
    kind: 'keypoints',
    label: 'Key points',
    subtitle: 'Main takeaways',
    minSources: 1,
    maxSources: 5,
    icon: ListChecks,
    iconBox: 'border-emerald-400/30 bg-emerald-500/20 text-emerald-300',
    activeBorder: 'border-emerald-400/35 bg-emerald-500/12 hover:border-emerald-400/60 hover:bg-emerald-500/20',
  },
  {
    kind: 'notes',
    label: 'Study notes',
    subtitle: 'Structured guide',
    minSources: 1,
    maxSources: 5,
    icon: NotebookPen,
    iconBox: 'border-amber-400/30 bg-amber-500/20 text-amber-300',
    activeBorder: 'border-amber-400/35 bg-amber-500/12 hover:border-amber-400/60 hover:bg-amber-500/20',
  },
  {
    kind: 'compare',
    label: 'Compare',
    subtitle: 'Cross-source analysis',
    minSources: 2,
    maxSources: 5,
    icon: GitCompare,
    iconBox: 'border-sky-400/30 bg-sky-500/20 text-sky-300',
    activeBorder: 'border-sky-400/35 bg-sky-500/12 hover:border-sky-400/60 hover:bg-sky-500/20',
  },
]

const KIND_META = {
  quiz: {
    label: 'quiz',
    icon: HelpCircle,
    bg: 'bg-violet-500/15 border-violet-400/25 text-[#c4b5fd]',
  },
  summary: {
    label: 'summary',
    icon: FileText,
    bg: 'bg-indigo-500/15 border-indigo-400/25 text-indigo-300',
  },
  keypoints: {
    label: 'key points',
    icon: ListChecks,
    bg: 'bg-emerald-500/15 border-emerald-400/25 text-emerald-300',
  },
  notes: {
    label: 'study notes',
    icon: NotebookPen,
    bg: 'bg-amber-500/15 border-amber-400/25 text-amber-300',
  },
  compare: {
    label: 'comparison',
    icon: GitCompare,
    bg: 'bg-sky-500/15 border-sky-400/25 text-sky-300',
  },
}

function formatRelativeTime(iso) {
  if (!iso) return ''
  const ts = new Date(iso).getTime()
  if (!Number.isFinite(ts)) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
  if (diffSec < 60) return 'Just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin} min ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr} hr ago`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 7) return `${diffDay}d ago`
  return new Date(ts).toLocaleDateString()
}

export function StudioPanel({ collapsed = false, onToggleCollapse }) {
  const {
    sources,
    selectedIds,
    items,
    loadingItems,
    generating,
    quizScores,
    deleteItem,
    cancelGeneration,
  } = useWorkspace()

  const [createQuizOpen, setCreateQuizOpen] = useState(false)
  const [createOutputState, setCreateOutputState] = useState({
    open: false,
    kind: null,
    prefill: null,
  })
  const [activeQuiz, setActiveQuiz] = useState(null)
  const [activeDoc, setActiveDoc] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const selectedCount = selectedIds.length
  const generatingLabel = KIND_META[generating]?.label || 'output'

  const getTileState = (tile) => {
    const isGeneratingThis = generating === tile.kind
    const isGeneratingOther = Boolean(generating) && !isGeneratingThis

    if (isGeneratingThis) {
      return { disabled: false, hint: 'Generating…', isGeneratingThis: true }
    }
    if (isGeneratingOther) {
      return { disabled: true, hint: 'Generation in progress', isGeneratingThis: false }
    }
    if (selectedCount === 0) {
      return { disabled: true, hint: 'Select sources first', isGeneratingThis: false }
    }
    if (selectedCount < tile.minSources) {
      return {
        disabled: true,
        hint: `Select ${tile.minSources} or more sources`,
        isGeneratingThis: false,
      }
    }
    if (selectedCount > tile.maxSources) {
      return {
        disabled: true,
        hint: `Select at most ${tile.maxSources} sources`,
        isGeneratingThis: false,
      }
    }
    return { disabled: false, hint: tile.subtitle, isGeneratingThis: false }
  }

  const handleTileClick = (kind) => {
    if (kind === 'quiz') {
      setCreateQuizOpen(true)
      return
    }
    setCreateOutputState({ open: true, kind, prefill: null })
  }

  const handleOpenItem = (item) => {
    if (item.kind === 'quiz') {
      setActiveQuiz(item)
    } else {
      setActiveDoc(item)
    }
  }

  const handleRegenerateDoc = (item) => {
    const matchedIds = Array.isArray(item.source_ids) && item.source_ids.length > 0
      ? item.source_ids
      : Array.isArray(item.source_names)
        ? item.source_names
            .map((name) => sources.find((s) => s.name === name)?.id)
            .filter(Boolean)
        : []

    setActiveDoc(null)
    setCreateOutputState({
      open: true,
      kind: item.kind,
      prefill: {
        sourceIds: matchedIds.length > 0 ? matchedIds : selectedIds,
        language: item.language || undefined,
        topic: item.topic || '',
        chapter: item.chapter || null,
      },
    })
  }

  const handleDeleteFromViewer = async (item) => {
    await deleteItem(item.id)
    if (activeDoc?.id === item.id) {
      setActiveDoc(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await deleteItem(deleteTarget.id)
      if (activeQuiz?.id === deleteTarget.id) setActiveQuiz(null)
      if (activeDoc?.id === deleteTarget.id) setActiveDoc(null)
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  if (collapsed) {
    return (
      <aside className="glass flex h-full w-14 shrink-0 flex-col items-center gap-3 py-3">
        <IconButton aria-label="Expand studio panel" onClick={onToggleCollapse}>
          <PanelRightOpen className="h-4 w-4" />
        </IconButton>
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/15 text-[#c4b5fd]">
          <Sparkles className="h-4 w-4" />
        </div>
      </aside>
    )
  }

  return (
    <aside className="glass flex h-full w-full flex-col overflow-hidden lg:w-[340px] lg:shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3.5">
        <h2 className="text-sm font-semibold text-[#f4f2ff]">Studio</h2>
        {onToggleCollapse && (
          <IconButton
            aria-label="Collapse studio panel"
            onClick={onToggleCollapse}
            className="hidden lg:inline-flex h-8 w-8"
          >
            <PanelRightClose className="h-4 w-4" />
          </IconButton>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* 2-column grid of tiles */}
        <div className="grid grid-cols-2 gap-3">
          {STUDIO_TILES.map((tile) => {
            const Icon = tile.icon
            const { disabled, hint, isGeneratingThis } = getTileState(tile)
            return (
              <button
                key={tile.kind}
                type="button"
                disabled={disabled}
                onClick={() => handleTileClick(tile.kind)}
                className={`group flex flex-col items-start gap-2 rounded-2xl border p-3.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 ${
                  disabled
                    ? 'border-white/10 bg-white/4 opacity-60 cursor-not-allowed'
                    : `${tile.activeBorder} cursor-pointer`
                }`}
              >
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-xl border ${tile.iconBox}`}
                >
                  {isGeneratingThis ? <Spinner size="sm" /> : <Icon className="h-4 w-4" />}
                </div>
                <div className="min-w-0 w-full">
                  <p className="text-xs font-semibold text-[#f4f2ff]">{tile.label}</p>
                  <p className="truncate text-[11px] text-[#a9a3c9]">{hint}</p>
                </div>
              </button>
            )
          })}
        </div>

        {/* Your outputs */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#a9a3c9]">
              Your outputs
            </h3>
            {items.length > 0 && (
              <span className="text-[11px] text-[#a9a3c9]">{items.length}</span>
            )}
          </div>

          {generating && (
            <div className="rounded-2xl border border-violet-400/30 bg-violet-500/10 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#f4f2ff]">
                  <Spinner size="sm" />
                  <span>Generating {generatingLabel}…</span>
                </div>
                <button
                  type="button"
                  onClick={cancelGeneration}
                  className="text-[11px] font-medium text-rose-300 hover:text-rose-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <Skeleton className="h-3 w-3/4" />
            </div>
          )}

          {loadingItems && items.length === 0 ? (
            <div className="space-y-2.5">
              <Skeleton className="h-20 w-full rounded-2xl" />
              <Skeleton className="h-20 w-full rounded-2xl" />
            </div>
          ) : items.length === 0 && !generating ? (
            <EmptyState
              icon={Sparkles}
              title="No outputs yet"
              description="Select sources and choose a Studio tool above to generate quizzes, summaries, and notes."
              className="py-8"
            />
          ) : (
            <div className="space-y-2.5">
              {items.map((item) => {
                const meta = KIND_META[item.kind] || KIND_META.summary
                const Icon = meta.icon
                const sourceList = Array.isArray(item.source_names) ? item.source_names : []
                const relTime = formatRelativeTime(item.created_at)
                const subtitleParts = [
                  sourceList.length > 0 ? sourceList.join(', ') : null,
                  relTime || null,
                ].filter(Boolean)

                const questionCount = Array.isArray(item?.payload?.questions)
                  ? item.payload.questions.length
                  : 0
                const best = item.kind === 'quiz' ? quizScores[item.id] : null

                return (
                  <div
                    key={item.id}
                    className="group relative flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 transition hover:border-violet-400/40 hover:bg-white/8"
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenItem(item)}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 rounded-xl"
                    >
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${meta.bg}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="truncate text-sm font-medium text-[#f4f2ff]">
                          {item.title || 'Untitled output'}
                        </p>
                        {subtitleParts.length > 0 && (
                          <p className="truncate text-[11px] text-[#a9a3c9]">
                            {subtitleParts.join(' · ')}
                          </p>
                        )}
                        {item.kind === 'quiz' && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-[11px] text-[#c4b5fd]">
                              {questionCount} {questionCount === 1 ? 'question' : 'questions'}
                            </span>
                            {best && best.total > 0 && (
                              <Badge tone="success">
                                Best {best.score}/{best.total}
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                    </button>

                    <IconButton
                      aria-label={`Delete ${item.title || 'output'}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setDeleteTarget(item)
                      }}
                      className="h-7 w-7 shrink-0 text-[#a9a3c9] opacity-80 hover:text-rose-300 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create Quiz Modal */}
      <CreateQuizModal
        open={createQuizOpen}
        onClose={() => setCreateQuizOpen(false)}
        onCreated={(created) => setActiveQuiz(created)}
      />

      {/* Create Output Modal (Summary, Key points, Study notes, Compare) */}
      <CreateOutputModal
        open={createOutputState.open}
        kind={createOutputState.kind}
        prefill={createOutputState.prefill}
        onClose={() => setCreateOutputState((prev) => ({ ...prev, open: false }))}
        onCreated={(created) => setActiveDoc(created)}
      />

      {/* Quiz Player Modal */}
      <QuizPlayerModal item={activeQuiz} onClose={() => setActiveQuiz(null)} />

      {/* Document Viewer Modal */}
      <DocumentViewerModal
        item={activeDoc}
        onClose={() => setActiveDoc(null)}
        onRegenerate={handleRegenerateDoc}
        onDelete={handleDeleteFromViewer}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete studio output?"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#a9a3c9]">
            Are you sure you want to delete{' '}
            <span className="font-semibold text-[#f4f2ff]">
              {deleteTarget?.title || 'this output'}
            </span>
            ? This cannot be undone.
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
    </aside>
  )
}
