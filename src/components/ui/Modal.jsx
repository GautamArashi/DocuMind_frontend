import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { IconButton } from './IconButton'
import { renderIcon } from './renderIcon'

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function Modal({ open, onClose, title, icon, children, maxWidth = 'max-w-lg' }) {
  const panelRef = useRef(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (!open) return undefined

    const previousFocus = document.activeElement
    const panel = panelRef.current
    const focusables = panel?.querySelectorAll(FOCUSABLE_SELECTOR)
    if (focusables && focusables.length > 0) {
      focusables[0].focus()
    } else {
      panel?.focus()
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
        return
      }
      if (e.key === 'Tab' && panel) {
        const items = Array.from(panel.querySelectorAll(FOCUSABLE_SELECTOR))
        if (items.length === 0) {
          e.preventDefault()
          return
        }
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus()
      }
    }
  }, [open, onClose])

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-3 backdrop-blur-md md:items-center md:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={title || 'Dialog'}
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidth} max-h-[92dvh] overflow-y-auto rounded-[28px] border border-white/15 bg-[#191a22] p-5 shadow-2xl outline-none md:p-7`}
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              {title ? (
                <div className="flex items-center gap-2.5 min-w-0">
                  {icon && renderIcon(icon, 'h-5 w-5 shrink-0 text-[var(--accent)]')}
                  <h2 className="truncate text-xl font-semibold tracking-tight text-[#efeff3]">{title}</h2>
                </div>
              ) : (
                <span />
              )}
              <IconButton aria-label="Close modal" onClick={onClose} className="shrink-0">
                <X className="h-4 w-4" />
              </IconButton>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
