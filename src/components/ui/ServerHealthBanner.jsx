import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { WifiOff } from 'lucide-react'
import { apiUrl } from '../../lib/api'

const HEALTH_POLL_MS = 30_000

export function ServerHealthBanner() {
  const [unreachable, setUnreachable] = useState(false)

  useEffect(() => {
    let active = true

    const checkHealth = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const res = await fetch(apiUrl('/api/health'), { method: 'GET', cache: 'no-store' })
        if (!active) return
        setUnreachable(!res.ok && res.status >= 500)
      } catch {
        if (!active) return
        setUnreachable(true)
      }
    }

    const interval = setInterval(checkHealth, HEALTH_POLL_MS)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkHealth()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      active = false
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  if (!unreachable || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-400/35 bg-[#1a1038]/95 px-4 py-1.5 text-xs font-medium text-amber-200 shadow-lg backdrop-blur-md"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-300" />
      <span>Can&apos;t reach the server. Retrying…</span>
    </div>,
    document.body
  )
}
