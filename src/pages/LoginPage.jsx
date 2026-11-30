import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, ChevronRight } from 'lucide-react'
import { AuthField } from '../components/auth/AuthField'
import { useAuthMotion } from '../components/auth/AuthShell'
import { AuthSubmitButton } from '../components/auth/AuthSubmitButton'
import { GoogleSignInSection } from '../components/auth/GoogleSignInSection'
import { useToast } from '../components/ui'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { login } = useAuth()
  const { setAuthState, triggerError } = useAuthMotion()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const reduceMotion = useReducedMotion()
  const from = location.state?.from?.pathname || '/app'

  const identifierRef = useRef(null)
  const passwordRef = useRef(null)
  const redirectTimerRef = useRef(null)

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [succeeded, setSucceeded] = useState(false)

  useEffect(() => {
    setAuthState('idle')
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current)
    }
  }, [setAuthState])

  const finishSuccess = () => {
    setSucceeded(true)
    setAuthState('success')
    redirectTimerRef.current = setTimeout(
      () => navigate(from, { replace: true }),
      reduceMotion ? 0 : 600
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || succeeded) return
    setServerError('')

    const errors = {}
    if (!identifier.trim()) errors.identifier = 'Email or username is required.'
    if (!password) errors.password = 'Password is required.'

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      triggerError()
      if (errors.identifier) identifierRef.current?.focus()
      else if (errors.password) passwordRef.current?.focus()
      return
    }

    setFieldErrors({})
    setSubmitting(true)
    try {
      await login(identifier.trim(), password)
      finishSuccess()
    } catch (err) {
      triggerError()
      if (err instanceof TypeError) {
        toast.error('Network error. Please check your connection and try again.')
      } else {
        setServerError(err.message || 'Unable to log in.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleFocus = () => {
    if (!succeeded) setAuthState('focused')
  }

  const handleBlur = () => {
    if (!succeeded && !submitting) setAuthState('idle')
  }

  return (
    <div>
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="mb-6"
      >
        <h1 className="text-3xl font-medium tracking-tight text-[#efeff3]">Welcome back.</h1>
        <p className="mt-2 text-sm leading-6 text-[#a4a4b2]">
          Log in to your DocuMind AI workspace
        </p>
      </motion.div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <AuthField
          ref={identifierRef}
          label="Email or username"
          name="identifier"
          autoComplete="username"
          value={identifier}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={(e) => {
            setIdentifier(e.target.value)
            if (fieldErrors.identifier) setFieldErrors((p) => ({ ...p, identifier: '' }))
            if (serverError) setServerError('')
          }}
          valid={identifier.trim().length >= 3 && !fieldErrors.identifier}
          error={fieldErrors.identifier}
        />

        <AuthField
          ref={passwordRef}
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={(e) => {
            setPassword(e.target.value)
            if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }))
            if (serverError) setServerError('')
          }}
          error={fieldErrors.password}
        />

        <AnimatePresence>
          {serverError && (
            <motion.div
              role="alert"
              aria-live="polite"
              initial={reduceMotion ? false : { opacity: 0, y: -6, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -6, height: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden"
            >
              <div className="flex items-start gap-2.5 rounded-xl border border-[#ff6b8a]/35 bg-[#ff6b8a]/12 px-3.5 py-2.5 text-xs text-[#ffa1b6]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#ffa1b6]" />
                <span>{serverError}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AuthSubmitButton loading={submitting} success={succeeded}>
          Log in
          <ChevronRight className="h-4 w-4" />
        </AuthSubmitButton>
      </form>

      <GoogleSignInSection redirectTo={from} onSuccess={finishSuccess} />

      <p className="mt-6 text-center text-xs text-[#a4a4b2]">
        Don&apos;t have an account?{' '}
        <Link
          to="/signup"
          className="font-medium text-[var(--accent)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded px-1"
        >
          Sign up
        </Link>
      </p>
    </div>
  )
}
