import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { BookOpen, FileUp, Languages, Sparkles } from 'lucide-react'
import { GlassCard } from '../ui'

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

export function AuthLayout({ title, subtitle, children }) {
  const reduceMotion = useReducedMotion()

  return (
    <main className="mx-auto grid min-h-screen max-w-6xl items-center gap-8 px-4 py-8 lg:grid-cols-2 lg:gap-14 lg:px-8">
      {/* Left Hero Panel (hidden below 1024px) */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.35 }}
        className="glass relative hidden min-h-[600px] flex-col justify-between overflow-hidden p-10 lg:flex"
      >
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--on-accent)]">
              <BookOpen className="h-5 w-5" />
            </span>
            <span className="text-xl font-semibold tracking-tight text-[#efeff3]">
              DocuMind <span className="text-[var(--accent)]">AI</span>
            </span>
          </Link>

          <h2 className="mt-10 text-4xl font-medium leading-tight tracking-tight text-[#efeff3]">
            Your next
            <br />
            aha moment
            <br />
            <span className="text-[var(--accent)]">is waiting.</span>
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-300">
            Don&apos;t Just Read Documents. Understand Them.
          </p>
        </div>

        <div className="space-y-4">
          {FEATURES.map(({ icon: IconComp, title: featTitle, desc }) => (
            <div
              key={featTitle}
              className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-glow)] text-[var(--accent)]">
                <IconComp className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-[#efeff3]">{featTitle}</p>
                <p className="text-xs text-[#a4a4b2]">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="text-sm leading-7 text-slate-300">
          सीखें अपनी भाषा में। समझें अपने तरीके से।
        </p>
      </motion.section>

      {/* Right Auth Form Card */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <GlassCard className="!bg-white/[0.06] p-6 md:p-9">
          <div className="mb-6">
            <Link
              to="/"
              className="mb-5 inline-flex items-center gap-2 lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-xl"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--on-accent)]">
                <BookOpen className="h-4 w-4" />
              </span>
              <span className="text-lg font-semibold text-[#efeff3]">
                DocuMind <span className="text-[var(--accent)]">AI</span>
              </span>
            </Link>
            <h1 className="text-3xl font-medium tracking-tight text-[#efeff3]">{title}</h1>
            {subtitle && <p className="mt-2 text-sm leading-6 text-slate-300">{subtitle}</p>}
          </div>
          {children}
        </GlassCard>
      </motion.section>
    </main>
  )
}
