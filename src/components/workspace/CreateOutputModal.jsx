import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  BookOpen,
  FileText,
  GitCompare,
  ListChecks,
  NotebookPen,
  Search,
  Sparkles,
} from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { Button, Modal, Skeleton } from '../ui'
import { useWorkspace } from '../../context/WorkspaceContext'
import { get } from '../../lib/api'

const LANGUAGES = [
  { value: 'auto', label: 'Auto' },
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
]

const KIND_CONFIG = {
  summary: {
    title: 'Create summary',
    buttonLabel: 'Generate summary',
    icon: FileText,
  },
  keypoints: {
    title: 'Create key points',
    buttonLabel: 'Generate key points',
    icon: ListChecks,
  },
  notes: {
    title: 'Create study notes',
    buttonLabel: 'Generate study notes',
    icon: NotebookPen,
  },
  compare: {
    title: 'Compare sources',
    buttonLabel: 'Compare sources',
    icon: GitCompare,
  },
}

export function CreateOutputModal({ open, kind, prefill, onClose, onCreated }) {
  const { sources, selectedIds, language, generating, generateOutput, cancelGeneration } =
    useWorkspace()
  const reduceMotion = useReducedMotion()

  const cfg = KIND_CONFIG[kind] || KIND_CONFIG.summary
  const KindIcon = cfg.icon

  const effectiveSourceIds = useMemo(() => {
    if (prefill?.sourceIds && prefill.sourceIds.length > 0) {
      return prefill.sourceIds
    }
    return selectedIds
  }, [prefill?.sourceIds, selectedIds])

  const usedSources = useMemo(() => {
    const byId = new Map(sources.map((s) => [s.id, s]))
    return effectiveSourceIds.map((id) => byId.get(id)).filter(Boolean)
  }, [effectiveSourceIds, sources])

  const [outputLang, setOutputLang] = useState(language || 'auto')
  const [topic, setTopic] = useState('')
  const [scope, setScope] = useState('whole') // 'whole' | 'chapter'
  const [chapters, setChapters] = useState([])
  const [loadingOutline, setLoadingOutline] = useState(false)
  const [outlineFailed, setOutlineFailed] = useState(false)
  const [chapterQuery, setChapterQuery] = useState('')
  const [selectedChapter, setSelectedChapter] = useState(null)
  const [error, setError] = useState(null)

  const singleSourceId = effectiveSourceIds.length === 1 ? effectiveSourceIds[0] : null

  useEffect(() => {
    if (!open || !kind) return
    setOutputLang(prefill?.language || language || 'auto')
    setTopic(prefill?.topic || '')
    setScope(prefill?.chapter && singleSourceId ? 'chapter' : 'whole')
    setSelectedChapter(prefill?.chapter || null)
    setChapterQuery('')
    setError(null)
  }, [open, kind, prefill, language, singleSourceId])

  useEffect(() => {
    if (!open || kind !== 'summary' || !singleSourceId) {
      setChapters([])
      setLoadingOutline(false)
      setOutlineFailed(false)
      return undefined
    }

    let cancelled = false
    setLoadingOutline(true)
    setOutlineFailed(false)

    get(`/api/sources/${singleSourceId}/outline`)
      .then((data) => {
        if (cancelled) return
        const list = Array.isArray(data)
          ? data.filter((c) => c && typeof c.title === 'string' && c.title.trim())
          : []
        setChapters(list)
        if (list.length === 0) {
          setOutlineFailed(true)
          setScope('whole')
          setSelectedChapter(null)
        } else if (prefill?.chapter) {
          const match = list.find(
            (c) =>
              c.title === prefill.chapter.title &&
              c.start === prefill.chapter.start &&
              c.end === prefill.chapter.end
          )
          setSelectedChapter(match || list[0])
        } else {
          setSelectedChapter((prev) => prev || list[0])
        }
      })
      .catch(() => {
        if (cancelled) return
        setChapters([])
        setOutlineFailed(true)
        setScope('whole')
        setSelectedChapter(null)
      })
      .finally(() => {
        if (!cancelled) setLoadingOutline(false)
      })

    return () => {
      cancelled = true
    }
  }, [open, kind, singleSourceId, prefill?.chapter])

  const filteredChapters = useMemo(() => {
    const q = chapterQuery.trim().toLowerCase()
    if (!q) return chapters
    return chapters.filter((c) => c.title.toLowerCase().includes(q))
  }, [chapterQuery, chapters])

  const isGeneratingThis = Boolean(kind) && generating === kind
  const isGeneratingOther = Boolean(generating) && generating !== kind

  const canSubmit =
    !isGeneratingThis &&
    !isGeneratingOther &&
    effectiveSourceIds.length > 0 &&
    (kind !== 'compare' || effectiveSourceIds.length >= 2) &&
    effectiveSourceIds.length <= 5 &&
    (kind !== 'summary' || scope !== 'chapter' || Boolean(selectedChapter))

  const handleGenerate = async (e) => {
    if (e) e.preventDefault()
    if (!canSubmit) return
    setError(null)
    try {
      const created = await generateOutput({
        kind,
        source_ids: effectiveSourceIds,
        language: outputLang,
        topic: kind === 'compare' ? topic : undefined,
        chapter:
          kind === 'summary' && scope === 'chapter' && selectedChapter
            ? {
                title: selectedChapter.title,
                start: selectedChapter.start,
                end: selectedChapter.end,
              }
            : undefined,
      })
      if (created) {
        onClose()
        if (onCreated) onCreated(created)
      }
    } catch (err) {
      setError(err?.message || 'Generation failed. Please try again.')
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={cfg.title} icon={KindIcon} maxWidth="max-w-lg">
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5">
          <p className="text-xs font-medium text-[#c4b5fd]">
            Using {effectiveSourceIds.length}{' '}
            {effectiveSourceIds.length === 1 ? 'source' : 'sources'}
          </p>
          {usedSources.length > 0 && (
            <p className="mt-1 truncate text-xs text-[#a9a3c9]">
              {usedSources.map((s) => s.name).join(', ')}
            </p>
          )}
        </div>

        {isGeneratingThis ? (
          <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-violet-400/25 bg-violet-500/10 px-6 py-8 text-center">
            <motion.div
              animate={reduceMotion ? undefined : { rotate: 360 }}
              transition={
                reduceMotion ? undefined : { repeat: Infinity, duration: 2.4, ease: 'linear' }
              }
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/20 text-[#c4b5fd]"
            >
              <Sparkles className="h-6 w-6" />
            </motion.div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#f4f2ff]">
                Reading your sources and writing this… long documents can take up to a minute
              </p>
              <p className="text-xs text-[#a9a3c9]">
                You can close this window and keep working while it finishes.
              </p>
            </div>
            <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full w-1/2 rounded-full bg-gradient-to-r from-violet-400 to-indigo-400"
                animate={reduceMotion ? undefined : { x: ['-100%', '200%'] }}
                transition={
                  reduceMotion ? undefined : { repeat: Infinity, duration: 1.4, ease: 'easeInOut' }
                }
              />
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Button variant="secondary" size="sm" onClick={onClose}>
                Continue in background
              </Button>
              <Button variant="danger" size="sm" onClick={cancelGeneration}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleGenerate} className="space-y-4">
            {/* Summary Scope: Whole source vs Chapter */}
            {kind === 'summary' && singleSourceId && (loadingOutline || (!outlineFailed && chapters.length > 0)) && (
              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-[#c4b5fd]">Scope</label>
                {loadingOutline ? (
                  <div className="space-y-2 rounded-2xl border border-white/10 bg-white/4 p-3">
                    <Skeleton className="h-8 w-full rounded-xl" />
                    <Skeleton className="h-4 w-2/3" />
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setScope('whole')}
                        aria-pressed={scope === 'whole'}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                          scope === 'whole'
                            ? 'border-violet-400/50 bg-violet-500/25 text-[#f4f2ff]'
                            : 'border-white/10 bg-white/5 text-[#a9a3c9] hover:bg-white/10 hover:text-[#f4f2ff]'
                        }`}
                      >
                        Whole source
                      </button>
                      <button
                        type="button"
                        onClick={() => setScope('chapter')}
                        aria-pressed={scope === 'chapter'}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                          scope === 'chapter'
                            ? 'border-violet-400/50 bg-violet-500/25 text-[#f4f2ff]'
                            : 'border-white/10 bg-white/5 text-[#a9a3c9] hover:bg-white/10 hover:text-[#f4f2ff]'
                        }`}
                      >
                        Chapter
                      </button>
                    </div>

                    {scope === 'chapter' && (
                      <div className="space-y-2 rounded-2xl border border-white/10 bg-white/4 p-3">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#a9a3c9]" />
                          <input
                            type="text"
                            value={chapterQuery}
                            onChange={(e) => setChapterQuery(e.target.value)}
                            placeholder="Search chapters…"
                            aria-label="Search chapters"
                            className="w-full rounded-xl border border-white/12 bg-white/5 py-1.5 pl-8 pr-3 text-xs text-[#f4f2ff] placeholder-[#a9a3c9]/60 outline-none focus:border-violet-400"
                          />
                        </div>
                        <div
                          role="listbox"
                          aria-label="Chapters"
                          className="max-h-44 space-y-1 overflow-y-auto pr-1"
                        >
                          {filteredChapters.length === 0 ? (
                            <p className="py-3 text-center text-xs text-[#a9a3c9]">
                              No chapters match "{chapterQuery}"
                            </p>
                          ) : (
                            filteredChapters.map((ch, idx) => {
                              const isSelected =
                                selectedChapter &&
                                selectedChapter.title === ch.title &&
                                selectedChapter.start === ch.start &&
                                selectedChapter.end === ch.end
                              const rangeLabel =
                                ch.start === ch.end
                                  ? `Unit ${ch.start}`
                                  : `Units ${ch.start}–${ch.end}`
                              return (
                                <button
                                  key={`${ch.title}_${ch.start}_${idx}`}
                                  type="button"
                                  role="option"
                                  aria-selected={Boolean(isSelected)}
                                  onClick={() => setSelectedChapter(ch)}
                                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition cursor-pointer ${
                                    isSelected
                                      ? 'border-violet-400/50 bg-violet-500/25 text-[#f4f2ff]'
                                      : 'border-transparent bg-white/4 text-[#a9a3c9] hover:bg-white/8 hover:text-[#f4f2ff]'
                                  }`}
                                >
                                  <span className="flex min-w-0 items-center gap-2">
                                    <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#c4b5fd]" />
                                    <span className="truncate font-medium">{ch.title}</span>
                                  </span>
                                  <span className="shrink-0 text-[11px] text-[#c4b5fd]">
                                    {rangeLabel}
                                  </span>
                                </button>
                              )
                            })
                          )}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Compare optional topic */}
            {kind === 'compare' && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="compare-topic-input" className="text-xs font-medium text-[#c4b5fd]">
                    Compare on <span className="text-[#a9a3c9]">(optional)</span>
                  </label>
                  <span className="text-[11px] text-[#a9a3c9]">{topic.length}/200</span>
                </div>
                <input
                  id="compare-topic-input"
                  type="text"
                  maxLength={200}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. main arguments, methodology"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-[#f4f2ff] placeholder-[#a9a3c9]/60 outline-none focus:border-violet-400"
                />
                <p className="mt-1 text-[11px] text-[#a9a3c9]">
                  Leave empty to compare main topics and conclusions
                </p>
              </div>
            )}

            {/* Language */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#c4b5fd]">Language</label>
              <div className="grid grid-cols-3 gap-2">
                {LANGUAGES.map((l) => {
                  const active = outputLang === l.value
                  return (
                    <button
                      key={l.value}
                      type="button"
                      onClick={() => setOutputLang(l.value)}
                      aria-pressed={active}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'border-violet-400/50 bg-violet-500/25 text-[#f4f2ff]'
                          : 'border-white/10 bg-white/5 text-[#a9a3c9] hover:bg-white/10 hover:text-[#f4f2ff]'
                      }`}
                    >
                      {l.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-rose-400/35 bg-rose-500/15 px-3.5 py-3 text-xs text-rose-100"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                <div className="flex-1 space-y-2">
                  <p>{error}</p>
                  <Button type="button" variant="secondary" size="sm" onClick={() => handleGenerate()}>
                    Try again
                  </Button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={!canSubmit}>
                <KindIcon className="h-4 w-4" />
                {cfg.buttonLabel}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  )
}
