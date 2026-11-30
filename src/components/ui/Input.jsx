import { useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

const BASE_FIELD =
  'min-h-12 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-2.5 text-sm text-[#efeff3] outline-none placeholder:text-[#a4a4b2]/70 transition-colors focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] disabled:opacity-50 disabled:cursor-not-allowed'

export function Input({
  label,
  error,
  type = 'text',
  id,
  ref,
  className = '',
  ...props
}) {
  const generatedId = useId()
  const fieldId = id || generatedId
  const errorId = `${fieldId}-error`
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const effectiveType = isPassword && showPassword ? 'text' : type

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={fieldId} className="text-xs font-medium text-[#c8c8d5]">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={fieldId}
          type={effectiveType}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`${BASE_FIELD} ${isPassword ? 'pr-12' : ''} ${error ? 'border-[#ff6b8a]/70 focus:border-[#ff6b8a] focus:ring-[#ff6b8a]/40' : ''} ${className}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-1 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-[#a4a4b2] hover:text-[#efeff3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-[#ffa1b6]">
          {error}
        </p>
      )}
    </div>
  )
}

export function Textarea({
  label,
  error,
  id,
  ref,
  rows = 4,
  className = '',
  ...props
}) {
  const generatedId = useId()
  const fieldId = id || generatedId
  const errorId = `${fieldId}-error`

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={fieldId} className="text-xs font-medium text-[#c8c8d5]">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`${BASE_FIELD} resize-y ${error ? 'border-[#ff6b8a]/70 focus:border-[#ff6b8a] focus:ring-[#ff6b8a]/40' : ''} ${className}`}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="text-xs text-[#ffa1b6]">
          {error}
        </p>
      )}
    </div>
  )
}
