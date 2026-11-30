import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  Check,
  Copy,
  Download,
  FileText,
  GitCompare,
  ListChecks,
  NotebookPen,
  Printer,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react'
import { Badge, Button, EmptyState, IconButton, Modal, useToast } from '../ui'

const FONT_SIZE_KEY = 'documind_doc_font_size'
const FONT_SCALES = [
  { key: 'sm', label: 'Small', className: 'text-sm leading-relaxed' },
  { key: 'base', label: 'Medium', className: 'text-base leading-relaxed' },
  { key: 'lg', label: 'Large', className: 'text-lg leading-relaxed' },
  { key: 'xl', label: 'Extra large', className: 'text-xl leading-relaxed' },
]

const KIND_META = {
  summary: { label: 'Summary', icon: FileText, tone: 'bg-indigo-500/15 border-indigo-400/25 text-indigo-300' },
  keypoints: { label: 'Key points', icon: ListChecks, tone: 'bg-emerald-500/15 border-emerald-400/25 text-emerald-300' },
  notes: { label: 'Study notes', icon: NotebookPen, tone: 'bg-amber-500/15 border-amber-400/25 text-amber-300' },
  compare: { label: 'Compare', icon: GitCompare, tone: 'bg-sky-500/15 border-sky-400/25 text-sky-300' },
}

function makeSlug(text, counts) {
  const base =
    String(text || '')
      .toLowerCase()
      .replace(/[`*_~[\]()]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\p{L}\p{N}-]/gu, '') || 'section'
  const n = (counts.get(base) || 0) + 1
  counts.set(base, n)
  return n === 1 ? base : `${base}-${n}`
}

function extractHeadings(markdown) {
  if (!markdown || typeof markdown !== 'string') return []
  const lines = markdown.split(/\r?\n/)
  const headings = []
  const counts = new Map()
  let inFence = false

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const match = /^(#{2,3})\s+(.+?)\s*#*$/.exec(line)
    if (!match) continue
    const level = match[1].length
    const rawText = match[2].replace(/[`*_~]/g, '').trim()
    if (!rawText) continue
    headings.push({
      id: makeSlug(rawText, counts),
      level,
      text: rawText,
    })
  }
  return headings
}

function formatCreatedTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function extractPlainText(node) {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(extractPlainText).join('')
  if (node && typeof node === 'object' && node.props?.children) {
    return extractPlainText(node.props.children)
  }
  return ''
}

export function DocumentViewerModal({ item, onClose, onRegenerate, onDelete }) {
  const toast = useToast()
  const reduceMotion = useReducedMotion()

  const [fontIdx, setFontIdx] = useState(() => {
    const saved = localStorage.getItem(FONT_SIZE_KEY)
    const idx = FONT_SCALES.findIndex((s) => s.key === saved)
    return idx >= 0 ? idx : 1
  })
  const [copied, setCopied] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const scrollContainerRef = useRef(null)

  useEffect(() => {
    localStorage.setItem(FONT_SIZE_KEY, FONT_SCALES[fontIdx].key)
  }, [fontIdx])

  useEffect(() => {
    if (!item) return undefined
    setCopied(false)
    setConfirmDelete(false)

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (confirmDelete) {
          setConfirmDelete(false)
        } else {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [confirmDelete, item, onClose])

  const markdown = typeof item?.payload?.markdown === 'string' ? item.payload.markdown.trim() : ''
  const headings = useMemo(() => extractHeadings(markdown), [markdown])
  const showToc = headings.length >= 3

  const markdownComponents = useMemo(() => {
    const slugCounts = new Map()
    const makeHeading = (Tag, cls) =>
      function Heading({ children }) {
        const text = extractPlainText(children)
        const id = makeSlug(text, slugCounts)
        return (
          <Tag id={id} className={cls}>
            {children}
          </Tag>
        )
      }

    return {
      h1: ({ children }) => (
        <h1 className="mt-6 mb-3 text-2xl font-bold tracking-tight text-[#f4f2ff] print:text-black first:mt-0">
          {children}
        </h1>
      ),
      h2: makeHeading(
        'h2',
        'mt-7 mb-2.5 scroll-mt-4 border-b border-white/10 pb-1.5 text-xl font-semibold text-[#f4f2ff] print:border-gray-300 print:text-black first:mt-0'
      ),
      h3: makeHeading(
        'h3',
        'mt-5 mb-2 scroll-mt-4 text-base font-semibold text-[#c4b5fd] print:text-gray-900'
      ),
      p: ({ children }) => (
        <p className="my-3 text-[#e8e5f8] print:text-gray-900">{children}</p>
      ),
      ul: ({ children }) => (
        <ul className="my-3 list-disc space-y-1.5 pl-6 text-[#e8e5f8] print:text-gray-900">
          {children}
        </ul>
      ),
      ol: ({ children }) => (
        <ol className="my-3 list-decimal space-y-1.5 pl-6 text-[#e8e5f8] print:text-gray-900">
          {children}
        </ol>
      ),
      li: ({ children }) => <li className="pl-1">{children}</li>,
      strong: ({ children }) => (
        <strong className="font-semibold text-[#ffffff] print:text-black">{children}</strong>
      ),
      blockquote: ({ children }) => (
        <blockquote className="my-4 rounded-r-xl border-l-3 border-violet-400 bg-violet-500/10 px-4 py-2.5 text-[#dcd6f7] print:border-gray-400 print:bg-gray-100 print:text-gray-800">
          {children}
        </blockquote>
      ),
      code: ({ inline, children }) =>
        inline ? (
          <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[0.88em] text-[#c4b5fd] print:bg-gray-100 print:text-gray-900">
            {children}
          </code>
        ) : (
          <pre className="my-3 overflow-x-auto rounded-xl border border-white/10 bg-[#0b0624]/80 p-3.5 font-mono text-xs text-[#e8e5f8] print:border-gray-300 print:bg-gray-100 print:text-gray-900">
            <code>{children}</code>
          </pre>
        ),
      table: ({ children }) => (
        <div className="my-4 overflow-x-auto rounded-xl border border-white/12 print:border-gray-300">
          <table className="w-full border-collapse text-left text-sm">{children}</table>
        </div>
      ),
      thead: ({ children }) => (
        <thead className="bg-white/8 text-[#f4f2ff] print:bg-gray-100 print:text-black">
          {children}
        </thead>
      ),
      th: ({ children }) => (
        <th className="border-b border-white/12 px-3.5 py-2.5 font-semibold print:border-gray-300">
          {children}
        </th>
      ),
      td: ({ children }) => (
        <td className="border-b border-white/8 px-3.5 py-2 text-[#e8e5f8] print:border-gray-200 print:text-gray-900">
          {children}
        </td>
      ),
      hr: () => <hr className="my-6 border-white/10 print:border-gray-300" />,
    }
  }, [markdown])

  if (!item || typeof document === 'undefined') return null

  const meta = KIND_META[item.kind] || KIND_META.summary
  const KindIcon = meta.icon
  const sourceNames = Array.isArray(item.source_names) ? item.source_names : []
  const createdLabel = formatCreatedTime(item.created_at)
  const fontClass = FONT_SCALES[fontIdx].className

  const handleCopy = async () => {
    if (!markdown) return
    try {
      await navigator.clipboard.writeText(markdown)
      setCopied(true)
      toast.success('Markdown copied to clipboard.')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Could not copy to clipboard.')
    }
  }

  const handleDownload = () => {
    if (!markdown) return
    const safeName = (item.title || meta.label || 'document')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${safeName || 'document'}.md`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const handlePrint = () => {
    window.print()
  }

  const handleScrollToHeading = (id) => {
    const container = scrollContainerRef.current
    if (!container) return
    const target = container.querySelector(`[id="${CSS.escape(id)}"]`)
    if (target) {
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
    }
  }

  const handleConfirmDelete = async () => {
    if (!onDelete || deleting) return
    setDeleting(true)
    try {
      await onDelete(item)
      setConfirmDelete(false)
      onClose()
    } finally {
      setDeleting(false)
    }
  }

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reduceMotion ? undefined : { opacity: 0 }}
        transition={{ duration: 0.16 }}
        onClick={onClose}
        className="print-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#060314]/80 p-0 sm:p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label={item.title || meta.label}
      >
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, scale: 0.97, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, scale: 0.97, y: 10 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => e.stopPropagation()}
          className="print-modal-wrapper relative flex h-full w-full flex-col overflow-hidden rounded-none border border-white/15 bg-[#191a22] shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-5xl sm:rounded-[28px]"
        >
          {/* Header */}
          <div className="print-hide flex flex-wrap items-start justify-between gap-3 border-b border-white/10 px-4 py-3.5 sm:px-6">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${meta.tone}`}
              >
                <KindIcon className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-base font-semibold text-[#f4f2ff]">
                    {item.title || meta.label}
                  </h2>
                  {createdLabel && (
                    <span className="text-xs text-[#a9a3c9]">{createdLabel}</span>
                  )}
                </div>
                {sourceNames.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {sourceNames.map((name, idx) => (
                      <Badge key={`${name}_${idx}`} tone="violet">
                        {name}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Action bar */}
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Font size control */}
              <div
                className="flex items-center rounded-xl border border-white/10 bg-white/5 p-0.5"
                role="group"
                aria-label="Font size"
              >
                <button
                  type="button"
                  disabled={fontIdx <= 0}
                  onClick={() => setFontIdx((i) => Math.max(0, i - 1))}
                  aria-label="Decrease font size"
                  className="rounded-lg px-2 py-1 text-xs font-semibold text-[#c4b5fd] hover:bg-white/10 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  A-
                </button>
                <button
                  type="button"
                  disabled={fontIdx >= FONT_SCALES.length - 1}
                  onClick={() => setFontIdx((i) => Math.min(FONT_SCALES.length - 1, i + 1))}
                  aria-label="Increase font size"
                  className="rounded-lg px-2 py-1 text-xs font-semibold text-[#c4b5fd] hover:bg-white/10 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  A+
                </button>
              </div>

              <IconButton aria-label="Copy markdown" title="Copy markdown" onClick={handleCopy} disabled={!markdown}>
                {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
              </IconButton>
              <IconButton aria-label="Download markdown" title="Download .md" onClick={handleDownload} disabled={!markdown}>
                <Download className="h-4 w-4" />
              </IconButton>
              <IconButton aria-label="Print or save as PDF" title="Print / Save as PDF" onClick={handlePrint} disabled={!markdown}>
                <Printer className="h-4 w-4" />
              </IconButton>
              {onRegenerate && (
                <IconButton
                  aria-label="Regenerate"
                  title="Regenerate"
                  onClick={() => onRegenerate(item)}
                >
                  <RefreshCw className="h-4 w-4" />
                </IconButton>
              )}
              {onDelete && (
                <IconButton
                  aria-label="Delete output"
                  title="Delete"
                  onClick={() => setConfirmDelete(true)}
                  className="hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </IconButton>
              )}
              <IconButton aria-label="Close document viewer" onClick={onClose}>
                <X className="h-4 w-4" />
              </IconButton>
            </div>
          </div>

          {/* Body */}
          <div ref={scrollContainerRef} className="print-document-root flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            {!markdown ? (
              <EmptyState
                icon={KindIcon}
                title="Document content is unavailable"
                description="This output has no markdown content to display."
                action={
                  <Button variant="secondary" onClick={onClose}>
                    Back to Studio
                  </Button>
                }
              />
            ) : (
              <div className="mx-auto flex max-w-4xl items-start gap-8">
                {/* Main reading column */}
                <article className={`min-w-0 flex-1 max-w-[70ch] ${fontClass}`}>
                  {/* Print-only title header */}
                  <div className="hidden print:block mb-6 border-b border-gray-300 pb-3">
                    <h1 className="text-2xl font-bold text-black">{item.title || meta.label}</h1>
                    {sourceNames.length > 0 && (
                      <p className="mt-1 text-xs text-gray-600">
                        Sources: {sourceNames.join(', ')}
                      </p>
                    )}
                  </div>

                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                    {markdown}
                  </ReactMarkdown>
                </article>

                {/* Sticky Table of Contents on desktop when >= 3 headings */}
                {showToc && (
                  <nav
                    aria-label="Table of contents"
                    className="print-hide hidden lg:block w-56 shrink-0 sticky top-2 rounded-2xl border border-white/10 bg-white/4 p-3.5"
                  >
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#a9a3c9]">
                      Contents
                    </p>
                    <ul className="space-y-1 max-h-[60vh] overflow-y-auto pr-1">
                      {headings.map((h) => (
                        <li key={h.id}>
                          <button
                            type="button"
                            onClick={() => handleScrollToHeading(h.id)}
                            className={`w-full truncate rounded-lg px-2 py-1 text-left text-xs text-[#a9a3c9] transition hover:bg-white/8 hover:text-[#f4f2ff] cursor-pointer ${
                              h.level === 3 ? 'pl-4 text-[11px]' : 'font-medium'
                            }`}
                          >
                            {h.text}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </nav>
                )}
              </div>
            )}
          </div>

          {/* Delete confirmation modal */}
          <Modal
            open={confirmDelete}
            onClose={() => !deleting && setConfirmDelete(false)}
            title="Delete studio output?"
            maxWidth="max-w-sm"
          >
            <div className="space-y-4">
              <p className="text-sm text-[#a9a3c9]">
                Are you sure you want to delete{' '}
                <span className="font-semibold text-[#f4f2ff]">
                  {item.title || 'this output'}
                </span>
                ? This cannot be undone.
              </p>
              <div className="flex justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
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
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  )
}
