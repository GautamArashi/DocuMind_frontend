import { Spinner } from './Spinner'

const VARIANTS = {
  primary:
    'bg-[var(--accent)] text-[var(--on-accent)] shadow-[0_4px_24px_var(--accent-glow)] hover:brightness-110 border border-transparent',
  secondary:
    'bg-white/5 text-[#efeff3] border border-white/10 hover:bg-white/10',
  ghost:
    'bg-transparent text-[#a4a4b2] hover:text-[#efeff3] hover:bg-white/8 border border-transparent',
  danger:
    'bg-[#ff6b8a]/15 text-[#ffa1b6] border border-[#ff6b8a]/30 hover:bg-[#ff6b8a]/25',
}

const SIZES = {
  sm: 'min-h-10 px-3.5 py-2 text-xs rounded-xl gap-1.5',
  md: 'min-h-11 px-4 py-2.5 text-sm rounded-xl gap-2',
  lg: 'min-h-12 px-6 py-3 text-base rounded-2xl gap-2.5',
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  ...props
}) {
  const isDisabled = disabled || loading
  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center font-medium transition duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:opacity-60 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  )
}
