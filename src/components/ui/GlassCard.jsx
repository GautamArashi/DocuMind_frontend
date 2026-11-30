export function GlassCard({
  children,
  strong = false,
  className = '',
  ...props
}) {
  return (
    <div
      className={`${strong ? 'glass-strong' : 'glass'} ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
