import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Check, FileText } from 'lucide-react'

const LazyHero3DCanvas = lazy(() => import('./Hero3DCanvas'))

function detectWebGLSupport() {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('webgl2'))
    )
  } catch {
    return false
  }
}

class CanvasErrorBoundary extends Component {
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

function HeroStaticIllustration() {
  return (
    <div className="relative flex h-full w-full items-center justify-center" aria-hidden="true">
      <div className="relative h-48 w-[340px]">
        <div className="absolute right-6 top-8 h-36 w-48 rotate-[12deg] rounded-2xl border border-[var(--accent)]/25 bg-[#1b1f1a]/90 p-5 shadow-lg">
          <div className="mb-4 flex items-center gap-2">
            <span className="rounded bg-[#f4bc70]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#f4bc70]">
              PPTX
            </span>
            <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
          </div>
          <div className="h-2 w-28 rounded-full bg-white/15" />
          <div className="mt-3 h-2 w-20 rounded-full bg-white/10" />
        </div>

        <div className="absolute left-3 top-2 w-52 -rotate-[8deg] rounded-2xl border border-white/15 bg-[#22242d]/95 p-5 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-glow)] text-[var(--accent)]">
              <FileText className="h-4 w-4" />
            </span>
            <span className="rounded bg-[var(--accent-glow)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
              PDF
            </span>
          </div>
          <div className="text-sm font-medium text-[#efeff3]">Big ideas, made simple.</div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-white/15" />
          <div className="mt-2 h-1.5 w-4/5 rounded-full bg-white/10" />
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-glow)] px-2 py-1 text-xs text-[var(--accent)]">
            <Check className="h-3 w-3" /> Aha moment unlocked
          </div>
        </div>

        <span className="absolute right-1 top-0 text-2xl text-[var(--accent)]">✦</span>
        <span className="absolute bottom-1 left-0 text-lg text-[#c4b5fd]">✧</span>
      </div>
    </div>
  )
}

export function Hero3D({ onClick, variant = 'home', authState = 'idle', className = '' }) {
  const reduceMotion = useReducedMotion()
  const containerRef = useRef(null)

  const [canRender3D, setCanRender3D] = useState(false)
  const [inView, setInView] = useState(true)
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : document.visibilityState === 'visible'
  )

  useEffect(() => {
    const check = () => {
      const lowPower =
        window.innerWidth < 640 ||
        (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4)
      setCanRender3D(!reduceMotion && !lowPower && detectWebGLSupport())
    }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [reduceMotion])

  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const obs = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { threshold: 0.05 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  const paused = !inView || !tabVisible

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      onClick={onClick}
      className={`relative ${
        variant === 'auth'
          ? 'h-full w-full'
          : 'h-[220px] w-full shrink-0 sm:h-[240px] lg:w-[380px]'
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {canRender3D ? (
        <CanvasErrorBoundary fallback={<HeroStaticIllustration />}>
          <Suspense fallback={<HeroStaticIllustration />}>
            <LazyHero3DCanvas paused={paused} variant={variant} authState={authState} />
          </Suspense>
        </CanvasErrorBoundary>
      ) : (
        <HeroStaticIllustration />
      )}
    </div>
  )
}
