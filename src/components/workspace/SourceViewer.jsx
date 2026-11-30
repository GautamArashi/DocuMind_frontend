import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, ChevronLeft, ChevronRight, FileText, X } from 'lucide-react'
import { IconButton, Skeleton } from '../ui'
import { get, getBlob } from '../../lib/api'
import { findHighlightRange } from '../../lib/citations'

function HighlightedText({ text, snippet }) {
  const markRef = useRef(null)
  const range = snippet ? findHighlightRange(text, snippet) : null

  useEffect(() => {
    if (range && markRef.current) {
      markRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }, [range, text])

  if (!range) {
    return <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#f4f2ff]">{text}</div>
  }

  const before = text.slice(0, range.start)
  const match = text.slice(range.start, range.end)
  const after = text.slice(range.end)

  return (
    <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[#f4f2ff]">
      {before}
      <mark
        ref={markRef}
        className="rounded bg-violet-500/35 px-0.5 text-[#f4f2ff] ring-1 ring-violet-400/60 shadow-[0_0_12px_rgba(139,92,246,0.45)]"
      >
        {match}
      </mark>
      {after}
    </div>
  )
}

export function SourceViewer({ viewer, onClose, onChangeUnit }) {
  const reduceMotion = useReducedMotion()
  const isPdf = viewer?.kind === 'pdf'

  const [mode, setMode] = useState('pdf')
  const [unitData, setUnitData] = useState(null)
  const [unitLoading, setUnitLoading] = useState(false)
  const [unitError, setUnitError] = useState('')

  const [pdfUrl, setPdfUrl] = useState(null)
  const [pdfLoading, setPdfLoading] = useState(false)
  const [pdfError, setPdfError] = useState('')

  // Reset mode when opening a different source
  useEffect(() => {
    if (!viewer) return
    setMode(viewer.kind === 'pdf' ? 'pdf' : 'text')
  }, [viewer?.sourceId, viewer?.kind])

  // Close on Escape
  useEffect(() => {
    if (!viewer) return undefined
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [viewer, onClose])

  // Fetch unit text + label
  useEffect(() => {
    if (!viewer?.sourceId || !viewer?.unit) return undefined
    const ctrl = new AbortController()
    setUnitLoading(true)
    setUnitError('')

    get(`/api/sources/${viewer.sourceId}/units/${viewer.unit}`, { signal: ctrl.signal })
      .then((data) => {
        setUnitData(data)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setUnitError(err.message || "Couldn't load this page.")
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setUnitLoading(false)
      })

    return () => ctrl.abort()
  }, [viewer?.sourceId, viewer?.unit])

  // Fetch original PDF blob once per sourceId when in PDF mode
  useEffect(() => {
    if (!viewer?.sourceId || !isPdf || mode !== 'pdf') {
      setPdfUrl(null)
      return undefined
    }
    const ctrl = new AbortController()
    let objectUrl = null
    setPdfLoading(true)
    setPdfError('')

    getBlob(`/api/sources/${viewer.sourceId}/file`, { signal: ctrl.signal })
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob)
        setPdfUrl(objectUrl)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setPdfError(err.message || "Couldn't load the PDF file.")
        }
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setPdfLoading(false)
      })

    return () => {
      ctrl.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [viewer?.sourceId, isPdf, mode])

  const total = unitData?.total || viewer?.total || 1
  const currentUnit = viewer?.unit || 1

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {viewer && (
        <motion.aside
          initial={reduceMotion ? false : { opacity: 0, x: 32 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, x: 32 }}
          transition={{ duration: 0.2 }}
          aria-label="Source viewer"
          className="glass-strong fixed inset-0 z-50 flex flex-col overflow-hidden rounded-none lg:inset-auto lg:top-[4.75rem] lg:right-4 lg:bottom-4 lg:z-40 lg:w-[min(580px,46vw)] lg:rounded-3xl"
        >
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 shrink-0 text-[#c4b5fd]" />
                <h2 className="truncate text-sm font-semibold text-[#f4f2ff]" title={viewer.sourceName}>
                  {viewer.sourceName}
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-[#a9a3c9]">
                {unitData?.label || viewer.label || `Unit ${currentUnit}`}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              {isPdf && (
                <div
                  role="group"
                  aria-label="Viewer mode"
                  className="mr-1 inline-flex rounded-xl border border-white/12 bg-white/5 p-0.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setMode('pdf')}
                    className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                      mode === 'pdf'
                        ? 'bg-gradient-to-r from-violet-500 to-indigo-500 text-white'
                        : 'text-[#a9a3c9] hover:text-[#f4f2ff]'
                    }`}
                  >
                    Original PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('text')}
                    className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                      mode === 'text'
                        ? 'bg-gradient-to-r from-violet-500 to-indigo-500 text-white'
                        : 'text-[#a9a3c9] hover:text-[#f4f2ff]'
                    }`}
                  >
                    Text
                  </button>
                </div>
              )}

              <IconButton
                aria-label="Previous unit"
                disabled={currentUnit <= 1}
                onClick={() => onChangeUnit(currentUnit - 1)}
                className="h-8 w-8"
              >
                <ChevronLeft className="h-4 w-4" />
              </IconButton>
              <span className="min-w-[3.5rem] text-center text-xs text-[#a9a3c9]">
                {currentUnit} / {total}
              </span>
              <IconButton
                aria-label="Next unit"
                disabled={currentUnit >= total}
                onClick={() => onChangeUnit(currentUnit + 1)}
                className="h-8 w-8"
              >
                <ChevronRight className="h-4 w-4" />
              </IconButton>

              <IconButton aria-label="Close source viewer" onClick={onClose} className="ml-1 h-8 w-8">
                <X className="h-4 w-4" />
              </IconButton>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-4">
            {isPdf && mode === 'pdf' ? (
              pdfLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-8 w-1/3" />
                  <Skeleton className="h-[65vh] w-full" />
                </div>
              ) : pdfError ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-rose-200">
                  <AlertCircle className="h-6 w-6 text-rose-300" />
                  <p>{pdfError}</p>
                </div>
              ) : pdfUrl ? (
                <iframe
                  key={`${viewer.sourceId}-${currentUnit}`}
                  src={`${pdfUrl}#page=${currentUnit}`}
                  title={`${viewer.sourceName} page ${currentUnit}`}
                  className="h-full min-h-[70vh] w-full rounded-2xl border border-white/10 bg-white"
                />
              ) : null
            ) : unitLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ) : unitError ? (
              <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-rose-200">
                <AlertCircle className="h-6 w-6 text-rose-300" />
                <p>Couldn&apos;t load this page</p>
              </div>
            ) : unitData ? (
              <HighlightedText text={unitData.text || '(Empty page)'} snippet={viewer.snippet} />
            ) : null}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>,
    document.body
  )
}
