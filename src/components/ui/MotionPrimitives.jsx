import { useEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'

export function CountUp({ value, duration = 0.6 }) {
  const reduceMotion = useReducedMotion()
  const target = Number.isFinite(Number(value)) ? Number(value) : 0
  const [display, setDisplay] = useState(reduceMotion ? target : 0)

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(target)
      return undefined
    }
    const controls = animate(0, target, {
      duration,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    })
    return () => controls.stop()
  }, [target, duration, reduceMotion])

  return <>{display}</>
}

export function StaggeredWords({ text, className = '', delay = 0 }) {
  const reduceMotion = useReducedMotion()
  const words = String(text || '').split(/\s+/).filter(Boolean)

  if (reduceMotion) {
    return <span className={className}>{text}</span>
  }

  return (
    <span className={className}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}_${idx}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: delay + idx * 0.045, ease: 'easeOut' }}
          className="inline-block mr-[0.25em] last:mr-0"
        >
          {word}
        </motion.span>
      ))}
    </span>
  )
}

export function MagneticButton({
  children,
  className = '',
  disabled = false,
  onClick,
  type = 'button',
  ...props
}) {
  const reduceMotion = useReducedMotion()
  const ref = useRef(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const springX = useSpring(x, { stiffness: 260, damping: 18 })
  const springY = useSpring(y, { stiffness: 260, damping: 18 })

  const handleMove = (e) => {
    if (reduceMotion || disabled || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const dx = e.clientX - (rect.left + rect.width / 2)
    const dy = e.clientY - (rect.top + rect.height / 2)
    x.set(Math.max(-6, Math.min(6, dx * 0.16)))
    y.set(Math.max(-4, Math.min(4, dy * 0.16)))
  }

  const handleLeave = () => {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={reduceMotion ? undefined : { x: springX, y: springY }}
      whileTap={reduceMotion || disabled ? undefined : { scale: 0.96 }}
      className={`group relative overflow-hidden inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 text-sm font-medium text-[var(--on-accent)] shadow-[0_4px_24px_var(--accent-glow)] transition duration-200 hover:brightness-110 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    >
      {!reduceMotion && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 group-hover:translate-x-full"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </motion.button>
  )
}

export function TiltCard({ children, className = '', ...props }) {
  const reduceMotion = useReducedMotion()
  const ref = useRef(null)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false })

  const handleMove = (e) => {
    if (reduceMotion || !ref.current) return
    if (window.matchMedia('(pointer: coarse)').matches) return
    const rect = ref.current.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const ry = (px - 0.5) * 14 // max ~7-8 deg
    const rx = (0.5 - py) * 14
    setTilt({
      rx: Math.max(-8, Math.min(8, rx)),
      ry: Math.max(-8, Math.min(8, ry)),
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      active: true,
    })
  }

  const handleLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }))
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      animate={
        reduceMotion
          ? undefined
          : {
              rotateX: tilt.rx,
              rotateY: tilt.ry,
              y: tilt.active ? -4 : 0,
            }
      }
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      style={{ transformPerspective: 900, transformStyle: 'preserve-3d' }}
      className={`relative ${className}`}
      {...props}
    >
      {!reduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[24px] transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, var(--accent-glow), transparent 60%)`,
          }}
        />
      )}
      {children}
    </motion.div>
  )
}
