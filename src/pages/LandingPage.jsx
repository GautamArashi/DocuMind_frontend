import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { BookOpen, Check, ChevronRight, FileText, Layers, MessageSquare, Sparkles, Sun, Upload, Zap } from 'lucide-react'
import { Badge, Button, ElectricLogoHero, GlassCard, MagneticButton, StaggeredWords } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const FEATURES = [
  {
    icon: Upload,
    title: 'Upload anything',
    text: 'Documents, slides, spreadsheets, or your own notes. One calm place for everything.',
  },
  {
    icon: MessageSquare,
    title: 'Ask in your own language',
    text: 'English or हिन्दी. Clear answers with citations you can follow.',
  },
  {
    icon: Zap,
    title: 'Make knowledge stick',
    text: 'Quizzes, summaries, key points, study notes, and comparisons that last.',
  },
]

const STEPS = [
  ['Upload', 'Bring your sources together.'],
  ['Understand', 'See the bigger picture.'],
  ['Ask', 'Follow your curiosity.'],
  ['Practice', 'Make it second nature.'],
]

export function LandingPage() {
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const reduceMotion = useReducedMotion()

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-5 pb-20 md:px-8 lg:px-12">
      {/* Pill Header */}
      <header className="glass relative z-30 flex min-h-20 flex-wrap items-center justify-between gap-2 !rounded-[32px] px-4 py-3 md:!rounded-full md:px-6">
        <Link
          to="/"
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

        <nav
          className="order-3 flex w-full flex-wrap items-center justify-center gap-1 md:order-none md:w-auto"
          aria-label="Public navigation"
        >
          <a
            href="#features"
            className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-slate-300 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            Features
          </a>
          <a
            href="#how-it-works"
            className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-slate-300 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            How it works
          </a>
          {user ? (
            <Link to="/app">
              <Button className="!rounded-full">
                My notebooks
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-[#efeff3] transition hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                Log in
              </Link>
              <Link to="/signup">
                <Button className="!rounded-full">Sign up</Button>
              </Link>
            </>
          )}
        </nav>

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
        </div>
      </header>

      {/* Hero */}
      <main className="mx-auto max-w-6xl pb-12 pt-10 md:pt-16">
        <div className="flex flex-col items-center justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl text-center lg:text-left">
            <Badge tone="accent">A LITTLE CURIOSITY. A LOT OF POSSIBILITY.</Badge>
            <h1 className="mt-6 text-[38px] font-medium leading-[1.12] tracking-[-1.5px] text-[#efeff3] md:text-[60px]">
              <StaggeredWords text="Don't Just Read Documents." />
              <br />
              <span className="text-[var(--accent)]">
                <StaggeredWords text="Understand Them." delay={0.18} />
              </span>
            </h1>
            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.25 }}
              className="mx-auto mt-6 max-w-xl text-base leading-8 text-slate-300 lg:mx-0"
            >
              From a mountain of information to a moment of clarity. Your personal AI study companion, grounded in your sources.
            </motion.p>
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.32 }}
              className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start"
            >
              <Link to={user ? '/app' : '/signup'}>
                <MagneticButton className="!px-7 min-h-12 text-base">
                  {user ? 'Open my notebooks' : 'Get started'}
                  <ChevronRight className="h-4 w-4" />
                </MagneticButton>
              </Link>
              {!user && (
                <Link to="/login">
                  <Button variant="secondary" size="lg" className="!rounded-full !px-7">
                    Log in
                  </Button>
                </Link>
              )}
            </motion.div>
          </div>

          <div className="w-full max-w-[480px] shrink-0">
            <ElectricLogoHero />
          </div>
        </div>

        {/* Workspace Preview Card */}
        <GlassCard className="relative mx-auto mt-12 max-w-5xl overflow-hidden p-4 md:p-6">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
            <span className="flex items-center gap-2 text-sm text-[#efeff3]">
              <BookOpen className="h-4 w-4 text-[var(--accent)]" />
              Computer Science Essentials
            </span>
            <Badge>English ↔ हिन्दी</Badge>
          </div>
          <div className="grid gap-3 md:grid-cols-[1fr_1.8fr_1fr]">
            <div className="hidden rounded-2xl border border-white/10 p-4 md:block">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-medium text-[#efeff3]">
                Sources <Badge>3</Badge>
              </h2>
              {['Computer Science.pdf', 'Algorithms.docx', 'Lecture notes.pptx'].map((s, i) => (
                <div
                  key={s}
                  className="mb-3 flex items-center gap-2 rounded-xl bg-white/5 p-3 text-xs text-[#efeff3]"
                >
                  <FileText className="h-4 w-4 shrink-0 text-[#c4b5fd]" />
                  <span className="truncate flex-1">{s}</span>
                  {i < 2 && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />}
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-white/10 p-5">
              <div className="ml-8 rounded-2xl bg-[var(--accent-glow)] border border-[var(--accent)]/20 p-3 text-sm text-[#efeff3]">
                Explain stacks and queues simply.
              </div>
              <div className="mt-4 rounded-2xl bg-white/5 p-4 text-sm leading-7 text-[#efeff3]">
                <span className="flex items-center gap-2 text-xs font-medium text-[var(--accent)]">
                  <Sparkles className="h-4 w-4" />
                  DOCUMIND AI
                </span>
                <p className="mt-2 text-slate-200">
                  A stack is like a pile of plates — last in, first out. A queue is like waiting in line — first in, first out.{' '}
                  <span className="text-[var(--accent)]">[1] [2]</span>
                </p>
              </div>
              <Link to={user ? '/app' : '/signup'} className="mt-4 block">
                <Button variant="secondary" className="w-full">
                  Step inside the workspace
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="hidden rounded-2xl border border-white/10 p-4 md:block">
              <h2 className="mb-4 text-sm font-medium text-[#efeff3]">Studio</h2>
              <div className="grid grid-cols-2 gap-2">
                {[
                  [Zap, 'Quiz'],
                  [FileText, 'Summary'],
                  [Layers, 'Key points'],
                  [BookOpen, 'Study notes'],
                ].map(([IconComp, label]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-white/10 bg-[var(--accent-glow)] p-3 text-xs text-[#efeff3]"
                  >
                    <IconComp className="mb-3 h-4 w-4 text-[var(--accent)]" />
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Features */}
        <section id="features" className="scroll-mt-8 pt-20">
          <p className="mb-3 text-center text-xs tracking-[2px] text-[var(--accent)]">
            BUILT FOR YOUR LIGHTBULB MOMENTS
          </p>
          <h2 className="mb-8 text-center text-3xl font-medium text-[#efeff3]">
            Less overwhelm. More understanding.
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {FEATURES.map(({ icon: IconComp, title, text }) => (
              <GlassCard key={title} className="p-7">
                <span className="mb-5 inline-flex rounded-2xl bg-[var(--accent-glow)] p-3 text-[var(--accent)]">
                  <IconComp className="h-5 w-5" />
                </span>
                <h3 className="text-xl font-medium text-[#efeff3]">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-300">{text}</p>
              </GlassCard>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-8 py-20 text-center">
          <h2 className="mb-9 text-3xl font-medium text-[#efeff3]">
            A simpler path to &ldquo;I get it.&rdquo;
          </h2>
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {STEPS.map(([stepTitle, text], i) => (
              <div key={stepTitle}>
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[var(--accent)]/25 bg-[var(--accent-glow)] text-sm font-medium text-[var(--accent)]">
                  0{i + 1}
                </span>
                <h3 className="mt-4 text-lg font-medium text-[#efeff3]">{stepTitle}</h3>
                <p className="mt-2 text-sm text-slate-300">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-sm text-slate-300">
          <span>&copy; 2026 DocuMind AI &middot; Made for curious minds.</span>
          <div className="flex items-center gap-4">
            {import.meta.env.DEV && (
              <Link
                to="/dev-ui"
                className="inline-flex items-center gap-1 text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-lg px-2 py-1"
              >
                UI Foundations
                <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </footer>
      </main>
    </div>
  )
}
