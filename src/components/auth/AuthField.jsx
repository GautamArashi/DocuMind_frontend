import { useId, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react'

export function AuthField({
  label,
  error,
  valid = false,
  type = 'text',
  id,
  ref,
  value = '',
  onFocus,
  onBlur,
  onKeyDown,
  onKeyUp,
  className = '',
  ...props
}) {
  const generatedId = useId()
  const fieldId = id || generatedId
  const errorId = `${fieldId}-error`
  const reduceMotion = useReducedMotion()

  const [focused, setFocused] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [capsLock, setCapsLock] = useState(false)

  const isPassword = type === 'password'
  const effectiveType = isPassword && showPassword ? 'text' : type
  const hasValue = String(value ?? '').length > 0
  const floated = focused || hasValue

  const checkCaps = (e) => {
    if (!isPassword || typeof e.getModifierState !== 'function') return
    setCapsLock(Boolean(e.getModifierState('CapsLock')))
  }

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div
        className={`relative rounded-xl border bg-black/25 transition-all duration-200 ${
          error
            ? 'border-[#ff6b8a]/70 shadow-[0_0_0_1px_rgba(255,107,138,0.25)]'
            : focused
              ? 'border-[var(--accent)] shadow-[0_0_18px_var(--accent-glow)]'
              : 'border-white/10 hover:border-white/20'
        }`}
      >
        <label
          htmlFor={fieldId}
          className={`pointer-events-none absolute left-4 transition-all duration-200 ${
            floated
              ? 'top-2 text-[11px] font-medium text-[#c8c8d5]'
              : 'top-1/2 -translate-y-1/2 text-sm text-[#a4a4b2]'
          } ${focused && !error ? '!text-[var(--accent)]' : ''} ${error ? '!text-[#ffa1b6]' : ''}`}
        >
          {label}
        </label>

        <input
          ref={ref}
          id={fieldId}
          type={effectiveType}
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onFocus={(e) => {
            setFocused(true)
            checkCaps(e)
            onFocus?.(e)
          }}
          onBlur={(e) => {
            setFocused(false)
            setCapsLock(false)
            onBlur?.(e)
          }}
          onKeyDown={(e) => {
            checkCaps(e)
            onKeyDown?.(e)
          }}
          onKeyUp={(e) => {
            checkCaps(e)
            onKeyUp?.(e)
          }}
          className={`min-h-[54px] w-full bg-transparent px-4 pt-5 pb-1.5 text-sm text-[#efeff3] outline-none ${
            isPassword ? 'pr-20' : 'pr-11'
          }`}
          {...props}
        />

        {/* Right icons: validation indicator + password toggle */}
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {error ? (
            <AlertCircle className="h-4 w-4 text-[#ffa1b6]" aria-hidden="true" />
          ) : valid ? (
            <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          ) : null}

          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#a4a4b2] transition hover:bg-white/8 hover:text-[#efeff3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={showPassword ? 'hide' : 'show'}
                  initial={reduceMotion ? false : { scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={reduceMotion ? undefined : { scale: 0.7, opacity: 0 }}
                  transition={{ duration: 0.12 }}
                  className="inline-flex"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </motion.span>
              </AnimatePresence>
            </button>
          )}
        </div>
      </div>

      {/* Caps Lock warning */}
      <AnimatePresence>
        {isPassword && capsLock && focused && (
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
            className="text-[11px] font-medium text-[#f4bc70] px-1"
          >
            Caps Lock is on
          </motion.p>
        )}
      </AnimatePresence>

      {/* Smooth error text expand/collapse */}
      <AnimatePresence>
        {error && (
          <motion.p
            id={errorId}
            role="alert"
            aria-live="polite"
            initial={reduceMotion ? false : { opacity: 0, height: 0, y: -2 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, height: 0, y: -2 }}
            transition={{ duration: 0.16 }}
            className="overflow-hidden px-1 text-xs text-[#ffa1b6]"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}
