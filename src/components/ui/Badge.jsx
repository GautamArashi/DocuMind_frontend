import { renderIcon } from './renderIcon'

const TONES = {
  neutral: 'bg-white/[0.05] text-[#c8c8d5] border-white/15',
  accent: 'bg-[var(--accent-glow)] text-[var(--accent)] border-[var(--accent)]/25',
  violet: 'bg-[#c4b5fd]/10 text-[#c4b5fd] border-[#c4b5fd]/25',
  success: 'bg-[#6bd9cf]/10 text-[#6bd9cf] border-[#6bd9cf]/25',
  warning: 'bg-[#f4bc70]/10 text-[#f4bc70] border-[#f4bc70]/25',
  danger: 'bg-[#ff6b8a]/10 text-[#ffa1b6] border-[#ff6b8a]/25',
}

export function Badge({ children, icon, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${TONES[tone] || TONES.neutral} ${className}`}
    >
      {renderIcon(icon, 'h-3.5 w-3.5')}
      {children}
    </span>
  )
}
