import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  FileCode2,
  FileSpreadsheet,
  FileText,
  FolderPlus,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Presentation,
  Trash2,
} from 'lucide-react'
import { Badge, Button, EmptyState, IconButton, Modal, Skeleton, useToast } from '../ui'
import { useWorkspace } from '../../context/WorkspaceContext'

const KIND_META = {
  pdf: { icon: FileText, color: 'text-rose-300 bg-rose-500/15 border-rose-400/25', unit: ['page', 'pages'] },
  docx: { icon: FileText, color: 'text-sky-300 bg-sky-500/15 border-sky-400/25', unit: ['section', 'sections'] },
  pptx: { icon: Presentation, color: 'text-amber-300 bg-amber-500/15 border-amber-400/25', unit: ['slide', 'slides'] },
  xlsx: { icon: FileSpreadsheet, color: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/25', unit: ['row block', 'row blocks'] },
  csv: { icon: FileSpreadsheet, color: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/25', unit: ['row block', 'row blocks'] },
  text: { icon: FileText, color: 'text-violet-300 bg-violet-500/15 border-violet-400/25', unit: ['section', 'sections'] },
  html: { icon: FileCode2, color: 'text-indigo-300 bg-indigo-500/15 border-indigo-400/25', unit: ['section', 'sections'] },
}

function formatUnitCount(kind, count) {
  const [singular, plural] = KIND_META[kind]?.unit || ['unit', 'units']
  return `${count} ${count === 1 ? singular : plural}`
}

export function SourcesPanel({ collapsed = false, onToggleCollapse, onOpenAddModal, onOpenSource }) {
  const {
    sources,
    loadingSources,
    selectedIds,
    toggleSelect,
    selectAll,
    clearSelection,
    deleteSource,
  } = useWorkspace()
  const toast = useToast()
  const reduceMotion = useReducedMotion()

  const selectAllRef = useRef(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const totalCount = sources.length
  const selectedCount = selectedIds.length
  const allSelected = totalCount > 0 && selectedCount === Math.min(totalCount, 10)
  const someSelected = selectedCount > 0 && !allSelected

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someSelected
    }
  }, [someSelected])

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return
    setDeleting(true)
    try {
      await deleteSource(confirmDelete.id)
      setConfirmDelete(null)
    } catch (err) {
      toast.error(err.message || 'Failed to delete source.')
    } finally {
      setDeleting(false)
    }
  }

  if (collapsed) {
    return (
      <aside className="glass flex h-full w-14 shrink-0 flex-col items-center gap-3 py-3">
        <IconButton aria-label="Expand sources panel" onClick={onToggleCollapse}>
          <PanelLeftOpen className="h-4 w-4" />
        </IconButton>
        <IconButton aria-label="Add sources" onClick={onOpenAddModal}>
          <Plus className="h-4 w-4" />
        </IconButton>
        <Badge tone="violet" className="mt-1 px-1.5 py-0.5 text-[10px]">
          {selectedCount}
        </Badge>
      </aside>
    )
  }

  return (
    <aside className="glass flex h-full w-full flex-col overflow-hidden lg:w-80 lg:shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-[#f4f2ff]">Sources</h2>
          <Badge tone="neutral">{totalCount}</Badge>
        </div>
        <div className="flex items-center gap-1.5">
          <Button size="sm" onClick={onOpenAddModal}>
            <Plus className="h-3.5 w-3.5" /> Add sources
          </Button>
          {onToggleCollapse && (
            <IconButton
              aria-label="Collapse sources panel"
              onClick={onToggleCollapse}
              className="hidden lg:inline-flex h-8 w-8"
            >
              <PanelLeftClose className="h-4 w-4" />
            </IconButton>
          )}
        </div>
      </div>

      {/* Select all bar */}
      {totalCount > 0 && (
        <div className="flex items-center justify-between border-b border-white/10 bg-white/3 px-4 py-2.5 text-xs">
          <label className="flex items-center gap-2 cursor-pointer text-[#f4f2ff]">
            <input
              ref={selectAllRef}
              type="checkbox"
              checked={allSelected}
              onChange={() => (allSelected || someSelected ? clearSelection() : selectAll())}
              className="h-4 w-4 rounded border-white/25 bg-white/10 accent-violet-500 cursor-pointer"
            />
            <span>Select all</span>
          </label>
          <span className="text-[#a9a3c9]">
            {selectedCount} of {totalCount} selected
          </span>
        </div>
      )}

      {/* List */}
      <div className="flex-1 overflow-y-auto p-3">
        {loadingSources ? (
          <div className="space-y-2.5">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : totalCount === 0 ? (
          <EmptyState
            icon={<FolderPlus className="h-5 w-5" />}
            title="Add your first source"
            description="Upload PDFs, Word docs, slides, spreadsheets, or paste text."
            action={
              <Button size="sm" onClick={onOpenAddModal}>
                <Plus className="h-3.5 w-3.5" /> Add sources
              </Button>
            }
          />
        ) : (
          <ul className="space-y-2">
            <AnimatePresence initial={false}>
              {sources.map((src) => {
                const meta = KIND_META[src.kind] || KIND_META.text
                const Icon = meta.icon
                const checked = selectedIds.includes(src.id)

                return (
                  <motion.li
                    key={src.id}
                    layout={!reduceMotion}
                    initial={reduceMotion ? false : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.16 }}
                    className={`group flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 transition-colors ${
                      checked
                        ? 'border-violet-400/40 bg-violet-500/12'
                        : 'border-white/8 bg-white/4 hover:bg-white/8'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(src.id)}
                      aria-label={`Select ${src.name}`}
                      className="h-4 w-4 shrink-0 rounded border-white/25 bg-white/10 accent-violet-500 cursor-pointer"
                    />

                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${meta.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onOpenSource?.(src)}
                        className="block w-full truncate text-left text-xs font-medium text-[#f4f2ff] hover:text-[#c4b5fd] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-violet-400 rounded"
                        title={src.name}
                      >
                        {src.name}
                      </button>
                      <p className="text-[11px] text-[#a9a3c9]">
                        {formatUnitCount(src.kind, src.units)}
                      </p>
                    </div>

                    <IconButton
                      aria-label={`Delete ${src.name}`}
                      onClick={() => setConfirmDelete(src)}
                      className="h-8 w-8 shrink-0 opacity-80 hover:text-rose-300 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                  </motion.li>
                )
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>

      {/* Delete confirmation modal */}
      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => !deleting && setConfirmDelete(null)}
        title="Delete source"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-[#a9a3c9]">
          Delete <span className="font-semibold text-[#f4f2ff]">{confirmDelete?.name}</span>? This also
          removes it from Chat and Studio.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" size="sm" disabled={deleting} onClick={() => setConfirmDelete(null)}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" loading={deleting} onClick={handleConfirmDelete}>
            Delete
          </Button>
        </div>
      </Modal>
    </aside>
  )
}
