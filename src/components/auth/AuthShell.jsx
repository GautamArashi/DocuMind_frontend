import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { BookOpen, FileUp, Languages, Sparkles, Sun } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { ElectricLogoHero } from '../ui'

const AuthMotionContext = createContext(null)

export function useAuthMotion() {
  const ctx = useContext(AuthMotionContext)
  return (
    ctx || {
      authState: 'idle',
      setAuthState: () => {},
      triggerError: () => {},
    }
  )
}

const FEATURES = [
  {
    icon: FileUp,
    title: 'Upload anything',
    desc: 'Documents, slides, spreadsheets, or your own notes.',
  },
  {
    icon: Languages,
    title: 'Ask in your own language',
    desc: 'English or हिन्दी. Clear answers with citations you can follow.',
  },
  {
    icon: Sparkles,
    title: 'Make knowledge stick',
    desc: 'Quizzes, summaries, key points, study notes, and comparisons.',
  },
]

export function AuthShell() {
  const { pathname } = useLocation()
  const { theme, toggleTheme } = useTheme()
  const reduceMotion = useReducedMotion()

  const [authState, setAuthState] = useState('idle') // 'idle' | 'focused' | 'error' | 'success'
  const [shakeKey, setShakeKey] = useState(0)

  const cardRef = useRef(null)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false })

  const triggerError = useCallback(() => {
    setAuthState('error')
    setShakeKey((k) => k + 1)
  }, [])

  const handleCardMove = (e) => {
    if (reduceMotion || !cardRef.current) return
    if (window.matchMedia('(pointer: coarse)').matches) return
    const rect = cardRef.current.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    setTilt({
      rx: Math.max(-4, Math.min(4, (0.5 - py) * 8)),
      ry: Math.max(-4, Math.min(4, (px - 0.5) * 8)),
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      active: true,
    })
  }

  const handleCardLeave = () => {
    setTilt((p) => ({ ...p, rx: 0, ry: 0, active: false }))
  }

  return (
    <AuthMotionContext.Provider value={{ authState, setAuthState, triggerError }}>
      <main className="mx-auto flex min-h-screen w-full max-w-[1100px] items-center px-4 py-8 lg:px-8">
        <div className="grid w-full grid-cols-1 items-stretch gap-6 lg:grid-cols-2 lg:gap-8">
          {/* Left Hero Panel with ElectricLogo (stays mounted across /login <-> /signup) */}
          <section className="glass relative hidden flex-col justify-between overflow-hidden p-8 lg:flex">
            {/* ElectricLogo Canvas layer */}
            <div className="pointer-events-none absolute inset-x-0 top-10 opacity-90">
              <ElectricLogoHero heightClass="h-[340px]" scale={0.62} interactive={false} />
            </div>

            {/* Soft gradient scrim for text contrast */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b0b10]/50 via-transparent to-[#0b0b10]/85"
            />

            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <Link
                  to="/"
                  className="inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_4px_18px_var(--accent-glow)]">
                    <BookOpen className="h-5 w-5" />
                  </span>
                  <span className="text-xl font-semibold tracking-tight text-[#efeff3]">
                    DocuMind <span className="text-[var(--accent)]">AI</span>
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={`Switch to ${theme === 'Lime' ? 'Violet' : 'Lime'} theme`}
                  title={`${theme} theme`}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-black/25 text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <Sun className="h-4 w-4" />
                </button>
              </div>

              <h2 className="mt-7 text-3xl font-medium leading-tight tracking-tight text-[#efeff3]">
                Don&apos;t Just Read Documents.{' '}
                <span className="text-[var(--accent)]">Understand Them.</span>
              </h2>
            </div>

            <div className="relative z-10 mt-44 space-y-3">
              {FEATURES.map(({ icon: IconComp, title: featTitle, desc }) => (
                <div
                  key={featTitle}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#12131b]/75 px-4 py-2.5 backdrop-blur-md"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-glow)] text-[var(--accent)]">
                    <IconComp className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#efeff3]">{featTitle}</p>
                    <p className="truncate text-xs text-[#a4a4b2]">{desc}</p>
                  </div>
                </div>
              ))}

              <p className="pt-2 text-sm leading-8 text-slate-300">
                सीखें अपनी भाषा में। समझें अपने तरीके से।
              </p>
            </div>
          </section>

          {/* Right Form Card Column */}
          <div className="flex flex-col justify-center">
            {/* Compact logo header below 1024px */}
            <div className="mb-5 flex items-center justify-between lg:hidden">
              <Link
                to="/"
                className="inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--on-accent)]">
                  <BookOpen className="h-5 w-5" />
                </span>
                <span className="text-lg font-semibold text-[#efeff3]">
                  DocuMind <span className="text-[var(--accent)]">AI</span>
                </span>
              </Link>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'Lime' ? 'Violet' : 'Lime'} theme`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <Sun className="h-4 w-4" />
              </button>
            </div>

            {/* Tilting + shaking glass-strong card with rotating conic accent border */}
            <motion.div
              key={shakeKey}
              ref={cardRef}
              onMouseMove={handleCardMove}
              onMouseLeave={handleCardLeave}
              animate={
                reduceMotion
                  ? undefined
                  : authState === 'error'
                    ? {
                        x: [0, -8, 8, -5, 5, 0],
                        rotateX: tilt.rx,
                        rotateY: tilt.ry,
                      }
                    : {
                        x: 0,
                        rotateX: tilt.rx,
                        rotateY: tilt.ry,
                      }
              }
              transition={
                authState === 'error'
                  ? { duration: 0.35 }
                  : { type: 'spring', stiffness: 220, damping: 22 }
              }
              style={{ transformPerspective: 1000 }}
              className="relative flex flex-1 flex-col justify-center overflow-hidden rounded-[28px] p-[1px] shadow-2xl"
            >
              {/* Slowly rotating conic-gradient accent border */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -inset-[50%] opacity-45 ${
                  reduceMotion ? '' : 'animate-[spin_12s_linear_infinite]'
                }`}
                style={{
                  background:
                    'conic-gradient(from 0deg, transparent 0deg, var(--accent) 45deg, transparent 110deg, rgba(196,181,253,0.45) 210deg, transparent 290deg)',
                }}
              />

              {/* Card surface */}
              <div className="relative flex flex-1 flex-col justify-center rounded-[27px] bg-[#16171f]/95 p-6 backdrop-blur-2xl md:p-9">
                {/* Soft pointer-follow glare */}
                {!reduceMotion && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[27px] transition-opacity duration-200"
                    style={{
                      opacity: tilt.active ? 1 : 0,
                      background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, var(--accent-glow), transparent 55%)`,
                    }}
                  />
                )}

                <div className="relative z-10">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={pathname}
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: 0.18 }}
                    >
                      <Outlet />
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </main>
    </AuthMotionContext.Provider>
  )
}
