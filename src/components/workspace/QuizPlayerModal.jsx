import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  HelpCircle,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react'
import { Badge, Button, EmptyState, IconButton, useToast } from '../ui'
import { useWorkspace } from '../../context/WorkspaceContext'

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

function shuffleArray(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function normalizeQuestions(item) {
  const rawList = Array.isArray(item?.payload?.questions) ? item.payload.questions : []
  return rawList
    .map((q, idx) => {
      if (!q || typeof q !== 'object') return null
      const prompt = typeof q.question === 'string' ? q.question.trim() : ''
      const rawOptions = Array.isArray(q.options)
        ? q.options.map((opt) => (typeof opt === 'string' ? opt.trim() : String(opt ?? '').trim())).filter(Boolean)
        : []
      if (!prompt || rawOptions.length < 2) return null

      const parsedIdx = Number.isInteger(q.answer_index) ? q.answer_index : Number.parseInt(q.answer_index, 10)
      const safeAnswerIndex =
        Number.isFinite(parsedIdx) && parsedIdx >= 0 && parsedIdx < rawOptions.length ? parsedIdx : 0

      // Track correctness per option object so shuffling options preserves correctness reliably
      const options = rawOptions.map((text, optIdx) => ({
        id: `${idx}_${optIdx}`,
        text,
        isCorrect: optIdx === safeAnswerIndex,
      }))

      return {
        id: `q_${idx}`,
        question: prompt,
        options,
        explanation: typeof q.explanation === 'string' ? q.explanation.trim() : '',
        source: typeof q.source === 'string' ? q.source.trim() : '',
      }
    })
    .filter(Boolean)
}

function formatDuration(ms) {
  const totalSec = Math.max(1, Math.round(ms / 1000))
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`
}

function getScoreMessage(pct) {
  if (pct >= 90) return "Outstanding! You've mastered this material."
  if (pct >= 70) return 'Great job! You have a solid grasp of the concepts.'
  if (pct >= 50) return 'Good effort! Review the missed questions to lock it in.'
  return 'Keep practicing! Use Review mode to revise the key concepts.'
}

function buildPlainTextQuiz(title, questions) {
  const lines = [title || 'Quiz', '='.repeat((title || 'Quiz').length), '']
  questions.forEach((q, idx) => {
    lines.push(`${idx + 1}. ${q.question}`)
    q.options.forEach((opt, optIdx) => {
      const letter = OPTION_LETTERS[optIdx] || String(optIdx + 1)
      const marker = opt.isCorrect ? ' [Correct]' : ''
      lines.push(`   ${letter}) ${opt.text}${marker}`)
    })
    if (q.explanation) {
      lines.push(`   Explanation: ${q.explanation}`)
    }
    if (q.source) {
      lines.push(`   Source: ${q.source}`)
    }
    lines.push('')
  })
  return lines.join('\n')
}

export function QuizPlayerModal({ item, onClose }) {
  const { saveQuizScore } = useWorkspace()
  const toast = useToast()
  const reduceMotion = useReducedMotion()

  const baseQuestions = useMemo(() => normalizeQuestions(item), [item])
  const quizTitle = item?.payload?.title || item?.title || 'Quiz'

  const [tab, setTab] = useState('practice') // 'practice' | 'review'
  const [deck, setDeck] = useState([])
  const [isRetrySubset, setIsRetrySubset] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({}) // { [q.id]: selectedOptionId }
  const [showResults, setShowResults] = useState(false)
  const [startedAt, setStartedAt] = useState(() => Date.now())
  const [elapsedMs, setElapsedMs] = useState(0)
  const [expandedIds, setExpandedIds] = useState({})
  const [confirmExit, setConfirmExit] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const [copied, setCopied] = useState(false)

  const questionHeadingRef = useRef(null)
  const closeTriggerRef = useRef(null)

  // Initialize / reset when item changes
  useEffect(() => {
    if (!item) return
    setTab('practice')
    setDeck(baseQuestions)
    setIsRetrySubset(false)
    setCurrentIndex(0)
    setAnswers({})
    setShowResults(false)
    setStartedAt(Date.now())
    setElapsedMs(0)
    setExpandedIds({})
    setConfirmExit(false)
    setAnnouncement('')
    setCopied(false)
  }, [item, baseQuestions])

  const attemptInProgress =
    Boolean(item) &&
    tab === 'practice' &&
    !showResults &&
    deck.length > 0 &&
    Object.keys(answers).length > 0

  const requestClose = useCallback(() => {
    if (attemptInProgress) {
      setConfirmExit(true)
    } else {
      onClose()
    }
  }, [attemptInProgress, onClose])

  const currentQuestion = deck[currentIndex] || null
  const selectedOptionId = currentQuestion ? answers[currentQuestion.id] : undefined
  const isRevealed = Boolean(selectedOptionId)

  const handleSelectOption = useCallback(
    (option) => {
      if (!currentQuestion || answers[currentQuestion.id]) return
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: option.id }))
      const correctOpt = currentQuestion.options.find((o) => o.isCorrect)
      const correctLetter =
        OPTION_LETTERS[currentQuestion.options.findIndex((o) => o.isCorrect)] || ''
      if (option.isCorrect) {
        setAnnouncement(`Correct! ${currentQuestion.explanation || ''}`.trim())
      } else {
        setAnnouncement(
          `Incorrect. The correct answer is ${correctLetter}: ${correctOpt?.text || ''}. ${
            currentQuestion.explanation || ''
          }`.trim()
        )
      }
    },
    [answers, currentQuestion]
  )

  const handleNext = useCallback(() => {
    if (!currentQuestion || !answers[currentQuestion.id]) return
    if (currentIndex + 1 < deck.length) {
      setCurrentIndex((i) => i + 1)
      setAnnouncement('')
      requestAnimationFrame(() => {
        questionHeadingRef.current?.focus()
      })
    } else {
      const duration = Date.now() - startedAt
      setElapsedMs(duration)
      setShowResults(true)
      setAnnouncement('')
      if (!isRetrySubset && item?.id && deck.length > 0) {
        const finalScore = deck.reduce((acc, q) => {
          const picked = answers[q.id]
          const opt = q.options.find((o) => o.id === picked)
          return acc + (opt?.isCorrect ? 1 : 0)
        }, 0)
        saveQuizScore(item.id, finalScore, deck.length)
      }
    }
  }, [answers, currentIndex, currentQuestion, deck, isRetrySubset, item?.id, saveQuizScore, startedAt])

  // Keyboard shortcuts: Esc, A-D / 1-4, Enter / ArrowRight
  useEffect(() => {
    if (!item) return undefined

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (confirmExit) {
          setConfirmExit(false)
        } else {
          requestClose()
        }
        return
      }

      if (confirmExit || tab !== 'practice' || showResults || !currentQuestion) return

      const tag = document.activeElement?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea') return

      if (!answers[currentQuestion.id]) {
        const upper = e.key.toUpperCase()
        let optIdx = OPTION_LETTERS.indexOf(upper)
        if (optIdx === -1 && /^[1-6]$/.test(e.key)) {
          optIdx = Number.parseInt(e.key, 10) - 1
        }
        if (optIdx >= 0 && optIdx < currentQuestion.options.length) {
          e.preventDefault()
          handleSelectOption(currentQuestion.options[optIdx])
        }
      } else if (e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault()
        handleNext()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    answers,
    confirmExit,
    currentQuestion,
    handleNext,
    handleSelectOption,
    item,
    requestClose,
    showResults,
    tab,
  ])

  const startRetakeAll = () => {
    const reshuffled = shuffleArray(baseQuestions).map((q) => ({
      ...q,
      options: shuffleArray(q.options),
    }))
    setDeck(reshuffled)
    setIsRetrySubset(false)
    setCurrentIndex(0)
    setAnswers({})
    setShowResults(false)
    setStartedAt(Date.now())
    setElapsedMs(0)
    setExpandedIds({})
    setAnnouncement('')
  }

  const startRetryWrong = () => {
    const wrong = deck.filter((q) => {
      const picked = answers[q.id]
      const opt = q.options.find((o) => o.id === picked)
      return !opt?.isCorrect
    })
    if (wrong.length === 0) return
    const reshuffled = shuffleArray(wrong).map((q) => ({
      ...q,
      options: shuffleArray(q.options),
    }))
    setDeck(reshuffled)
    setIsRetrySubset(true)
    setCurrentIndex(0)
    setAnswers({})
    setShowResults(false)
    setStartedAt(Date.now())
    setElapsedMs(0)
    setExpandedIds({})
    setAnnouncement('')
  }

  const handleCopyQuiz = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainTextQuiz(quizTitle, baseQuestions))
      setCopied(true)
      toast.success('Quiz copied to clipboard.')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Could not copy to clipboard.')
    }
  }

  const toggleExpanded = (qId) => {
    setExpandedIds((prev) => ({ ...prev, [qId]: !prev[qId] }))
  }

  if (!item || typeof document === 'undefined') return null

  const correctCount = deck.reduce((acc, q) => {
    const picked = answers[q.id]
    const opt = q.options.find((o) => o.id === picked)
    return acc + (opt?.isCorrect ? 1 : 0)
  }, 0)
  const wrongCount = deck.length - correctCount
  const scorePct = deck.length > 0 ? Math.round((correctCount / deck.length) * 100) : 0
  const ringRadius = 46
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = ringCircumference * (1 - scorePct / 100)

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reduceMotion ? undefined : { opacity: 0 }}
        transition={{ duration: 0.16 }}
        onClick={requestClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#060314]/80 p-0 sm:p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label={quizTitle}
      >
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, scale: 0.97, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, scale: 0.97, y: 10 }}
          transition={{ duration: 0.18 }}
          onClick={(e) => e.stopPropagation()}
          className="relative flex h-full w-full flex-col overflow-hidden rounded-none border border-white/15 bg-[#191a22] shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-3xl sm:rounded-[28px]"
        >
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/15 text-[#c4b5fd]">
                <HelpCircle className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-[#f4f2ff]">{quizTitle}</h2>
                {Array.isArray(item.source_names) && item.source_names.length > 0 && (
                  <p className="truncate text-xs text-[#a9a3c9]">
                    {item.source_names.join(', ')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div
                role="tablist"
                aria-label="Quiz mode"
                className="flex rounded-xl border border-white/10 bg-white/5 p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'practice'}
                  onClick={() => setTab('practice')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    tab === 'practice'
                      ? 'bg-violet-500/30 text-[#f4f2ff] shadow-sm'
                      : 'text-[#a9a3c9] hover:text-[#f4f2ff]'
                  }`}
                >
                  Practice
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'review'}
                  onClick={() => setTab('review')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    tab === 'review'
                      ? 'bg-violet-500/30 text-[#f4f2ff] shadow-sm'
                      : 'text-[#a9a3c9] hover:text-[#f4f2ff]'
                  }`}
                >
                  Review
                </button>
              </div>
              <IconButton
                ref={closeTriggerRef}
                aria-label="Close quiz player"
                onClick={requestClose}
              >
                <X className="h-4 w-4" />
              </IconButton>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
            {baseQuestions.length === 0 ? (
              <EmptyState
                icon={HelpCircle}
                title="This quiz has no valid questions"
                description="The generated quiz data was incomplete or malformed."
                action={
                  <Button variant="secondary" onClick={onClose}>
                    Back to Studio
                  </Button>
                }
              />
            ) : tab === 'review' ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-[#a9a3c9]">
                    Showing all {baseQuestions.length} questions with answers &amp; explanations
                  </p>
                  <Button variant="secondary" size="sm" onClick={handleCopyQuiz}>
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy quiz as text'}
                  </Button>
                </div>

                <div className="space-y-4">
                  {baseQuestions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-5"
                    >
                      <div className="mb-3 flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold leading-relaxed text-[#f4f2ff]">
                          <span className="mr-2 text-[#c4b5fd]">{idx + 1}.</span>
                          {q.question}
                        </p>
                        {q.source && <Badge tone="violet">{q.source}</Badge>}
                      </div>

                      <div className="space-y-2">
                        {q.options.map((opt, optIdx) => {
                          const letter = OPTION_LETTERS[optIdx] || String(optIdx + 1)
                          return (
                            <div
                              key={opt.id}
                              className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed ${
                                opt.isCorrect
                                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100'
                                  : 'border-white/10 bg-white/3 text-[#a9a3c9]'
                              }`}
                            >
                              <span
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-xs font-semibold ${
                                  opt.isCorrect
                                    ? 'bg-emerald-500/30 text-emerald-200'
                                    : 'bg-white/10 text-[#a9a3c9]'
                                }`}
                              >
                                {letter}
                              </span>
                              <span className="flex-1">{opt.text}</span>
                              {opt.isCorrect && (
                                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-emerald-300">
                                  <CheckCircle2 className="h-4 w-4" />
                                  Correct
                                </span>
                              )}
                            </div>
                          )
                        })}
                      </div>

                      {q.explanation && (
                        <div className="mt-3 rounded-xl border border-white/10 bg-[#0b0624]/60 px-3.5 py-2.5 text-xs leading-relaxed text-[#c4b5fd]">
                          <span className="font-semibold text-[#f4f2ff]">Explanation: </span>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : showResults ? (
              /* Results Screen */
              <div className="space-y-6">
                <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-white/5 px-6 py-6 text-center">
                  <div className="relative flex h-28 w-28 items-center justify-center">
                    <svg className="h-28 w-28 -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
                      <circle
                        cx="56"
                        cy="56"
                        r={ringRadius}
                        fill="none"
                        stroke="rgba(255,255,255,0.1)"
                        strokeWidth="8"
                      />
                      <circle
                        cx="56"
                        cy="56"
                        r={ringRadius}
                        fill="none"
                        stroke={scorePct >= 70 ? '#34d399' : scorePct >= 50 ? '#fbbf24' : '#fb7185'}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-xl font-bold text-[#f4f2ff]">
                        {correctCount} / {deck.length}
                      </span>
                      <span className="text-xs font-medium text-[#c4b5fd]">{scorePct}%</span>
                    </div>
                  </div>

                  <p className="mt-4 text-base font-semibold text-[#f4f2ff]">
                    {getScoreMessage(scorePct)}
                  </p>
                  <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#a9a3c9]">
                    <Clock className="h-3.5 w-3.5" />
                    Time taken: {formatDuration(elapsedMs)}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    {wrongCount > 0 && (
                      <Button variant="primary" size="sm" onClick={startRetryWrong}>
                        <RotateCcw className="h-3.5 w-3.5" />
                        Retry wrong questions ({wrongCount})
                      </Button>
                    )}
                    <Button variant="secondary" size="sm" onClick={startRetakeAll}>
                      <Sparkles className="h-3.5 w-3.5" />
                      Retake all
                    </Button>
                    <Button variant="ghost" size="sm" onClick={onClose}>
                      Back to Studio
                    </Button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#a9a3c9]">
                    Question breakdown
                  </h3>
                  {deck.map((q, idx) => {
                    const pickedId = answers[q.id]
                    const pickedOpt = q.options.find((o) => o.id === pickedId)
                    const correctOpt = q.options.find((o) => o.isCorrect)
                    const isCorrect = Boolean(pickedOpt?.isCorrect)
                    const expanded = Boolean(expandedIds[q.id])

                    return (
                      <div
                        key={q.id}
                        className="rounded-2xl border border-white/10 bg-white/4 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleExpanded(q.id)}
                          aria-expanded={expanded}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/5 cursor-pointer"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {isCorrect ? (
                              <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-300" />
                            ) : (
                              <XCircle className="h-4.5 w-4.5 shrink-0 text-rose-300" />
                            )}
                            <span className="truncate text-sm font-medium text-[#f4f2ff]">
                              {idx + 1}. {q.question}
                            </span>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={`text-xs font-medium ${
                                isCorrect ? 'text-emerald-300' : 'text-rose-300'
                              }`}
                            >
                              {isCorrect ? 'Correct' : 'Incorrect'}
                            </span>
                            {expanded ? (
                              <ChevronUp className="h-4 w-4 text-[#a9a3c9]" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-[#a9a3c9]" />
                            )}
                          </div>
                        </button>

                        {expanded && (
                          <div className="space-y-2 border-t border-white/10 bg-[#0b0624]/45 px-4 py-3 text-xs leading-relaxed">
                            <p className="text-[#a9a3c9]">
                              <span className="font-semibold text-[#f4f2ff]">Your answer: </span>
                              <span className={isCorrect ? 'text-emerald-300' : 'text-rose-300'}>
                                {pickedOpt?.text || 'Not answered'}
                              </span>
                            </p>
                            {!isCorrect && correctOpt && (
                              <p className="text-[#a9a3c9]">
                                <span className="font-semibold text-[#f4f2ff]">Correct answer: </span>
                                <span className="text-emerald-300">{correctOpt.text}</span>
                              </p>
                            )}
                            {q.explanation && (
                              <p className="text-[#c4b5fd]">
                                <span className="font-semibold text-[#f4f2ff]">Explanation: </span>
                                {q.explanation}
                              </p>
                            )}
                            {q.source && (
                              <div className="pt-0.5">
                                <Badge tone="violet">{q.source}</Badge>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              /* Practice Mode */
              <div className="space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#a9a3c9]">
                    <span className="font-medium text-[#c4b5fd]">
                      Question {currentIndex + 1} of {deck.length}
                    </span>
                    <span>Press A–D or 1–4 to answer</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                      style={{ width: `${((currentIndex + 1) / deck.length) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Screen reader announcement for answer reveal */}
                <div className="sr-only" aria-live="polite" aria-atomic="true">
                  {announcement}
                </div>

                {currentQuestion && (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentQuestion.id}
                      initial={reduceMotion ? false : { opacity: 0, x: 14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, x: -14 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-4"
                    >
                      <h3
                        ref={questionHeadingRef}
                        tabIndex={-1}
                        className="text-base sm:text-lg font-semibold leading-relaxed text-[#f4f2ff] outline-none"
                      >
                        {currentQuestion.question}
                      </h3>

                      <div className="space-y-2.5" role="group" aria-label="Answer options">
                        {currentQuestion.options.map((opt, optIdx) => {
                          const letter = OPTION_LETTERS[optIdx] || String(optIdx + 1)
                          const isSelected = selectedOptionId === opt.id
                          const showCorrect = isRevealed && opt.isCorrect
                          const showWrong = isRevealed && isSelected && !opt.isCorrect

                          let cardStyle =
                            'border-white/12 bg-white/5 text-[#f4f2ff] hover:border-violet-400/45 hover:bg-white/10'
                          let badgeStyle = 'bg-white/10 text-[#c4b5fd]'

                          if (showCorrect) {
                            cardStyle = 'border-emerald-400/60 bg-emerald-500/20 text-emerald-50'
                            badgeStyle = 'bg-emerald-500/35 text-emerald-100'
                          } else if (showWrong) {
                            cardStyle = 'border-rose-400/60 bg-rose-500/20 text-rose-50'
                            badgeStyle = 'bg-rose-500/35 text-rose-100'
                          } else if (isRevealed) {
                            cardStyle = 'border-white/8 bg-white/3 text-[#a9a3c9] opacity-65'
                          }

                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={isRevealed}
                              aria-pressed={isSelected}
                              onClick={() => handleSelectOption(opt)}
                              className={`flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left text-sm leading-relaxed transition cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 ${cardStyle}`}
                            >
                              <span
                                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${badgeStyle}`}
                              >
                                {letter}
                              </span>
                              <span className="flex-1">{opt.text}</span>
                              {showCorrect && (
                                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-300">
                                  <CheckCircle2 className="h-4.5 w-4.5" />
                                  Correct
                                </span>
                              )}
                              {showWrong && (
                                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-rose-300">
                                  <XCircle className="h-4.5 w-4.5" />
                                  Incorrect
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </div>

                      {isRevealed && (
                        <motion.div
                          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.16 }}
                          className="space-y-3 rounded-2xl border border-white/12 bg-[#0b0624]/65 p-4"
                        >
                          {currentQuestion.explanation && (
                            <p className="text-sm leading-relaxed text-[#c4b5fd]">
                              <span className="font-semibold text-[#f4f2ff]">Explanation: </span>
                              {currentQuestion.explanation}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {currentQuestion.source ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/25 bg-violet-500/15 px-2.5 py-1 text-xs font-medium text-[#c4b5fd]">
                                <BookOpen className="h-3 w-3" />
                                {currentQuestion.source}
                              </span>
                            ) : (
                              <span />
                            )}
                            <Button onClick={handleNext}>
                              {currentIndex + 1 < deck.length ? 'Next' : 'See results'}
                              <ArrowRight className="h-4 w-4" />
                            </Button>
                          </div>
                        </motion.div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                )}
              </div>
            )}
          </div>

          {/* Confirm Exit Overlay when attempt is in progress */}
          {confirmExit && (
            <div
              className="fixed inset-0 z-60 flex items-center justify-center bg-[#060314]/80 p-4 backdrop-blur-sm"
              role="alertdialog"
              aria-modal="true"
              aria-label="Leave quiz confirmation"
            >
              <div className="glass-strong w-full max-w-sm p-5 space-y-4">
                <h3 className="text-base font-semibold text-[#f4f2ff]">Leave this quiz?</h3>
                <p className="text-sm text-[#a9a3c9]">
                  Your current attempt progress will be lost.
                </p>
                <div className="flex justify-end gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setConfirmExit(false)}>
                    Continue quiz
                  </Button>
                  <Button variant="danger" size="sm" onClick={onClose}>
                    Leave quiz
                  </Button>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  )
}
