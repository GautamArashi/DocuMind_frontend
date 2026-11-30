import { renderIcon } from './renderIcon'

export function EmptyState({ icon, title, description, action, className = '' }) {
  const renderedIcon = renderIcon(icon, 'h-6 w-6')
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-[24px] border border-dashed border-white/15 bg-white/[0.02] px-6 py-10 text-center ${className}`}
    >
      {renderedIcon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--accent)]/25 bg-[var(--accent-glow)] text-[var(--accent)]">
          {renderedIcon}
        </div>
      )}
      <h3 className="text-base font-semibold text-[#efeff3]">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[#a4a4b2]">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
