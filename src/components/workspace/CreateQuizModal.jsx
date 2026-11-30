import { useEffect, useState } from 'react'
import { AlertCircle, HelpCircle, Sparkles } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { Button, Modal } from '../ui'
import { useWorkspace } from '../../context/WorkspaceContext'

const PRESET_COUNTS = [5, 10, 15]
const DIFFICULTIES = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
]
const LANGUAGES = [
  { value: 'auto', label: 'Auto' },
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
]

export function CreateQuizModal({ open, onClose, onCreated }) {
  const { sources, selectedIds, language, generating, generateQuiz, cancelGeneration } = useWorkspace()
  const reduceMotion = useReducedMotion()

  const [countMode, setCountMode] = useState('preset') // 'preset' | 'custom'
  const [presetCount, setPresetCount] = useState(10)
  const [customCount, setCustomCount] = useState('8')
  const [difficulty, setDifficulty] = useState('medium')
  const [quizLang, setQuizLang] = useState(language || 'auto')
  const [topic, setTopic] = useState('')
  const [error, setError] = useState(null)

  useEffect(() => {
    if (open) {
      setQuizLang(language || 'auto')
      setError(null)
    }
  }, [open, language])

  const selectedSources = sources.filter((s) => selectedIds.includes(s.id))
  const isGenerating = generating === 'quiz'

  const parsedCustom = Number.parseInt(customCount, 10)
  const effectiveCount =
    countMode === 'preset' ? presetCount : Number.isFinite(parsedCustom) ? parsedCustom : 0
  const customValid = countMode !== 'custom' || (effectiveCount >= 3 && effectiveCount <= 20)

  const handleGenerate = async (e) => {
    if (e) e.preventDefault()
    if (isGenerating || selectedIds.length === 0 || !customValid) return
    setError(null)
    try {
      const created = await generateQuiz({
        source_ids: selectedIds,
        language: quizLang,
        count: effectiveCount,
        difficulty,
        topic,
      })
      if (created) {
        onClose()
        if (onCreated) onCreated(created)
      }
    } catch (err) {
      setError(err?.message || 'Could not generate quiz. Please try again.')
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create quiz" maxWidth="max-w-lg">
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5">
          <p className="text-xs font-medium text-[#c4b5fd]">
            Using {selectedSources.length} {selectedSources.length === 1 ? 'source' : 'sources'}
          </p>
          {selectedSources.length > 0 && (
            <p className="mt-1 truncate text-xs text-[#a9a3c9]">
              {selectedSources.map((s) => s.name).join(', ')}
            </p>
          )}
        </div>

        {isGenerating ? (
          <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-violet-400/25 bg-violet-500/10 px-6 py-8 text-center">
            <motion.div
              animate={reduceMotion ? undefined : { rotate: 360 }}
              transition={reduceMotion ? undefined : { repeat: Infinity, duration: 2.4, ease: 'linear' }}
              className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/20 text-[#c4b5fd]"
            >
              <Sparkles className="h-6 w-6" />
            </motion.div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-[#f4f2ff]">
                Generating your quiz… this can take 10-30 seconds
              </p>
              <p className="text-xs text-[#a9a3c9]">
                You can close this window and keep working while it finishes.
              </p>
            </div>
            <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full w-1/2 rounded-full bg-gradient-to-r from-violet-400 to-indigo-400"
                animate={reduceMotion ? undefined : { x: ['-100%', '200%'] }}
                transition={reduceMotion ? undefined : { repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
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
            {/* Number of questions */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#c4b5fd]">
                Number of questions
              </label>
              <div className="grid grid-cols-4 gap-2">
                {PRESET_COUNTS.map((num) => {
                  const active = countMode === 'preset' && presetCount === num
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => {
                        setCountMode('preset')
                        setPresetCount(num)
                      }}
                      aria-pressed={active}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'border-violet-400/50 bg-violet-500/25 text-[#f4f2ff]'
                          : 'border-white/10 bg-white/5 text-[#a9a3c9] hover:bg-white/10 hover:text-[#f4f2ff]'
                      }`}
                    >
                      {num}
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={() => setCountMode('custom')}
                  aria-pressed={countMode === 'custom'}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                    countMode === 'custom'
                      ? 'border-violet-400/50 bg-violet-500/25 text-[#f4f2ff]'
                      : 'border-white/10 bg-white/5 text-[#a9a3c9] hover:bg-white/10 hover:text-[#f4f2ff]'
                  }`}
                >
                  Custom
                </button>
              </div>
              {countMode === 'custom' && (
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="number"
                    min={3}
                    max={20}
                    value={customCount}
                    onChange={(e) => setCustomCount(e.target.value)}
                    aria-label="Custom number of questions (3 to 20)"
                    className="w-24 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-[#f4f2ff] outline-none focus:border-violet-400"
                  />
                  <span className={`text-xs ${customValid ? 'text-[#a9a3c9]' : 'text-rose-300'}`}>
                    Enter a number between 3 and 20
                  </span>
                </div>
              )}
            </div>

            {/* Difficulty */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#c4b5fd]">Difficulty</label>
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTIES.map((d) => {
                  const active = difficulty === d.value
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setDifficulty(d.value)}
                      aria-pressed={active}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'border-violet-400/50 bg-violet-500/25 text-[#f4f2ff]'
                          : 'border-white/10 bg-white/5 text-[#a9a3c9] hover:bg-white/10 hover:text-[#f4f2ff]'
                      }`}
                    >
                      {d.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Language */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#c4b5fd]">Language</label>
              <div className="grid grid-cols-3 gap-2">
                {LANGUAGES.map((l) => {
                  const active = quizLang === l.value
                  return (
                    <button
                      key={l.value}
                      type="button"
                      onClick={() => setQuizLang(l.value)}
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

            {/* Optional topic */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="quiz-topic-input" className="text-xs font-medium text-[#c4b5fd]">
                  Focus on a topic <span className="text-[#a9a3c9]">(optional)</span>
                </label>
                <span className="text-[11px] text-[#a9a3c9]">{topic.length}/200</span>
              </div>
              <input
                id="quiz-topic-input"
                type="text"
                maxLength={200}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Neural networks, Chapter 3..."
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-[#f4f2ff] placeholder-[#a9a3c9]/60 outline-none focus:border-violet-400"
              />
              <p className="mt-1 text-[11px] text-[#a9a3c9]">
                Leave empty to cover the whole material
              </p>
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
              <Button
                type="submit"
                disabled={selectedIds.length === 0 || !customValid || Boolean(generating)}
              >
                <HelpCircle className="h-4 w-4" />
                Generate quiz
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  )
}
