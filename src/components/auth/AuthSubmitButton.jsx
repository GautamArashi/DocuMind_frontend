import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check } from 'lucide-react'
import { Spinner } from '../ui'

export function AuthSubmitButton({
  children,
  loading = false,
  success = false,
  disabled = false,
  className = '',
}) {
  const reduceMotion = useReducedMotion()
  const isBusy = loading || success

  return (
    <motion.button
      type="submit"
      disabled={disabled || isBusy}
      whileTap={reduceMotion || disabled || isBusy ? undefined : { scale: 0.98 }}
      className={`group relative overflow-hidden inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--on-accent)] shadow-[0_6px_26px_var(--accent-glow)] transition-all duration-200 hover:brightness-110 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-75 ${className}`}
    >
      {!reduceMotion && !isBusy && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 group-hover:translate-x-full"
        />
      )}
      <AnimatePresence mode="wait" initial={false}>
        {success ? (
          <motion.span
            key="success"
            initial={reduceMotion ? false : { scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative z-10 inline-flex items-center gap-2"
          >
            <Check className="h-4 w-4 stroke-[2.5]" />
            Success
          </motion.span>
        ) : loading ? (
          <motion.span
            key="loading"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative z-10 inline-flex items-center gap-2"
          >
            <Spinner size="sm" className="!border-black/25 !border-t-black" />
            Please wait…
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative z-10 inline-flex items-center gap-2"
          >
            {children}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}
