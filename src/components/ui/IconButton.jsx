import { renderIcon } from './renderIcon'

export function IconButton({
  children,
  icon,
  'aria-label': ariaLabel,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      aria-label={ariaLabel}
      disabled={disabled}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#a4a4b2] transition-colors cursor-pointer hover:bg-white/10 hover:text-[#efeff3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {icon ? renderIcon(icon, 'h-4 w-4') : children}
    </button>
  )
}
