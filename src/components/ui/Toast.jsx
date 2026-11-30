import { createContext, useCallback, useContext, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

const STYLES = {
  success: {
    border: 'border-[var(--accent)]/35',
    icon: <CheckCircle2 className="h-4 w-4 text-[var(--accent)] shrink-0" />,
  },
  error: {
    border: 'border-[#ff6b8a]/40',
    icon: <AlertCircle className="h-4 w-4 text-[#ffa1b6] shrink-0" />,
  },
  info: {
    border: 'border-[#6bd9cf]/35',
    icon: <Info className="h-4 w-4 text-[#6bd9cf] shrink-0" />,
  },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const reduceMotion = useReducedMotion()

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const push = useCallback(
    (message, type = 'info', duration = 4000) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
      setToasts((prev) => [...prev, { id, message, type }])
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration)
      }
    },
    [dismiss]
  )

  const api = {
    success: (msg, duration) => push(msg, 'success', duration),
    error: (msg, duration) => push(msg, 'error', duration),
    info: (msg, duration) => push(msg, 'info', duration),
  }

  const toastContainer = (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[80] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 pointer-events-none"
    >
      <AnimatePresence>
        {toasts.map((t) => {
          const cfg = STYLES[t.type] || STYLES.info
          return (
            <motion.div
              key={t.id}
              initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className={`glass-strong pointer-events-auto flex items-start gap-2.5 px-4 py-3 text-sm text-[#f4f2ff] ${cfg.border}`}
            >
              <div className="mt-0.5">{cfg.icon}</div>
              <p className="flex-1 leading-snug">{t.message}</p>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="rounded-md p-0.5 text-[#a9a3c9] hover:text-[#f4f2ff] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      {typeof document !== 'undefined' ? createPortal(toastContainer, document.body) : toastContainer}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return ctx
}
