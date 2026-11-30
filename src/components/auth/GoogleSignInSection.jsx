import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Spinner, useToast } from '../ui'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { get } from '../../lib/api'

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

export function GoogleSignInSection({ redirectTo = '/app', onSuccess }) {
  const { googleLogin } = useAuth()
  const { theme } = useTheme()
  const toast = useToast()
  const navigate = useNavigate()
  const btnContainerRef = useRef(null)

  const [clientId, setClientId] = useState(undefined) // undefined=loading, null=disabled, string=enabled
  const [signingIn, setSigningIn] = useState(false)

  useEffect(() => {
    let active = true
    get('/api/auth/config', { auth: false })
      .then((cfg) => {
        if (active) setClientId(cfg?.google_client_id || null)
      })
      .catch(() => {
        if (active) setClientId(null)
      })
    return () => {
      active = false
    }
  }, [])

  const renderGoogleButton = useCallback(() => {
    const container = btnContainerRef.current
    if (!clientId || !container || !window.google?.accounts?.id) return
    container.innerHTML = ''
    window.google.accounts.id.initialize({
      client_id: clientId,
      locale: 'en',
      callback: async (response) => {
        if (!response?.credential) return
        setSigningIn(true)
        try {
          await googleLogin(response.credential)
          if (onSuccess) {
            onSuccess()
          } else {
            navigate(redirectTo, { replace: true })
          }
        } catch (err) {
          toast.error(err.message || 'Google sign-in failed.')
        } finally {
          setSigningIn(false)
        }
      },
    })
    const parentWidth = container.parentElement?.clientWidth || container.clientWidth || 320
    const measured = Math.floor(parentWidth)
    const width = Math.max(200, Math.min(400, measured))
    window.google.accounts.id.renderButton(container, {
      theme: 'filled_black',
      shape: 'pill',
      size: 'large',
      width,
      locale: 'en',
    })
  }, [clientId, googleLogin, navigate, onSuccess, redirectTo, toast])

  useEffect(() => {
    if (!clientId) return undefined

    let cancelled = false
    const container = btnContainerRef.current

    const handleLoad = () => {
      if (!cancelled) renderGoogleButton()
    }

    if (window.google?.accounts?.id) {
      renderGoogleButton()
    } else {
      let script = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`)
      if (!script) {
        script = document.createElement('script')
        script.src = GSI_SCRIPT_SRC
        script.async = true
        script.defer = true
        document.head.appendChild(script)
      }
      script.addEventListener('load', handleLoad)
    }

    let resizeObserver
    const observeTarget = container?.parentElement || container
    if (observeTarget && typeof ResizeObserver !== 'undefined') {
      let prevW = Math.floor(observeTarget.clientWidth || 0)
      resizeObserver = new ResizeObserver(() => {
        const nextW = Math.floor(observeTarget.clientWidth || 0)
        if (nextW > 0 && Math.abs(nextW - prevW) >= 4) {
          prevW = nextW
          if (!cancelled) renderGoogleButton()
        }
      })
      resizeObserver.observe(observeTarget)
    }

    return () => {
      cancelled = true
      resizeObserver?.disconnect()
      const script = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`)
      script?.removeEventListener('load', handleLoad)
      if (container) container.innerHTML = ''
    }
  }, [clientId, renderGoogleButton, theme])

  if (clientId === undefined) return null
  if (clientId === null && !import.meta.env.DEV) return null

  return (
    <div className="my-6">
      <div className="relative flex items-center justify-center">
        <div className="w-full border-t border-white/10" aria-hidden="true" />
        <span className="absolute whitespace-nowrap rounded-full bg-[#16171f] px-3 text-xs text-[#a4a4b2]">
          or continue with
        </span>
      </div>

      {clientId ? (
        <div className="mt-6 flex flex-col items-center gap-2">
          {signingIn && (
            <div className="flex items-center gap-2 text-xs text-[var(--accent)]">
              <Spinner size="sm" /> Signing in with Google...
            </div>
          )}
          <div
            className="flex h-[44px] w-full items-center justify-center"
          >
            <div
              ref={btnContainerRef}
              style={{
                colorScheme: 'light',
                clipPath: 'inset(2px round 9999px)',
              }}
              className="flex h-[44px] items-center justify-center overflow-hidden rounded-full"
            />
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-1.5">
          <Button variant="secondary" disabled className="w-full !rounded-full">
            Continue with Google
          </Button>
          <p className="text-center text-[11px] text-[#a4a4b2]">
            Google login is not configured (set GOOGLE_CLIENT_ID in backend/.env)
          </p>
        </div>
      )}
    </div>
  )
}
