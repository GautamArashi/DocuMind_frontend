import { Component, lazy, Suspense, useEffect, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { useTheme } from '../../context/ThemeContext'

const LazyElectricLogo = lazy(() => import('../ElectricLogo'))

function detectWebGL2Support() {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGL2RenderingContext && canvas.getContext('webgl2'))
  } catch {
    return false
  }
}

class ElectricErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed) return this.props.fallback
    return this.props.children
  }
}

function StaticLogoFallback({ glowColor }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative flex h-full w-full items-center justify-center"
    >
      <div
        className="absolute h-48 w-48 rounded-full opacity-25 blur-3xl"
        style={{ background: glowColor }}
      />
      <img
        src="/logo.svg"
        alt=""
        className="relative h-36 w-36 object-contain drop-shadow-[0_0_24px_var(--accent-glow)] sm:h-44 sm:w-44"
      />
    </div>
  )
}

export function ElectricLogoHero({
  className = '',
  heightClass = 'h-[320px] lg:h-[480px]',
  scale = 0.7,
  interactive = true,
}) {
  const { theme } = useTheme()
  const reduceMotion = useReducedMotion()
  const [canRender, setCanRender] = useState(false)

  useEffect(() => {
    const check = () => {
      const narrow = window.innerWidth < 640
      setCanRender(!reduceMotion && !narrow && detectWebGL2Support())
    }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [reduceMotion])

  const isViolet = theme === 'Violet'
  const color = isViolet ? '#e0d4ff' : '#eaffa0'
  const glowColor = isViolet ? '#8b5cf6' : '#d4f53c'
  const fallback = <StaticLogoFallback glowColor={glowColor} />

  return (
    <div
      aria-hidden="true"
      className={`relative w-full ${heightClass} ${interactive ? '' : 'pointer-events-none'} ${className}`}
    >
      {canRender ? (
        <ElectricErrorBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <LazyElectricLogo
              src="/logo.svg"
              color={color}
              glowColor={glowColor}
              scale={scale}
              strands={3}
              bend={0.6}
              crackle={1.5}
              arcs={0.95}
              speed={2.5}
              interactive={interactive}
              glow={0.65}
            />
          </Suspense>
        </ElectricErrorBoundary>
      ) : (
        fallback
      )}
    </div>
  )
}
