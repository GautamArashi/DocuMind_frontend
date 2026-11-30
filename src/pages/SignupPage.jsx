import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, ChevronRight } from 'lucide-react'
import { AuthField } from '../components/auth/AuthField'
import { useAuthMotion } from '../components/auth/AuthShell'
import { AuthSubmitButton } from '../components/auth/AuthSubmitButton'
import { GoogleSignInSection } from '../components/auth/GoogleSignInSection'
import { useToast } from '../components/ui'
import { useAuth } from '../context/AuthContext'

const USERNAME_RE = /^[A-Za-z0-9_.]{3,24}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function passwordStrength(pw) {
  if (!pw) return null
  let score = 0
  if (pw.length >= 8) score += 1
  if (pw.length >= 12) score += 1
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1
  if (/\d/.test(pw)) score += 1
  if (/[^A-Za-z0-9]/.test(pw)) score += 1

  if (pw.length < 8 || score <= 2) {
    return { label: 'Weak', segments: 1, color: 'bg-[#ff6b8a]', text: 'text-[#ffa1b6]' }
  }
  if (score === 3) {
    return { label: 'Okay', segments: 2, color: 'bg-[#f4bc70]', text: 'text-[#f4bc70]' }
  }
  if (score === 4) {
    return { label: 'Good', segments: 3, color: 'bg-[#6bd9cf]', text: 'text-[#6bd9cf]' }
  }
  return { label: 'Strong', segments: 4, color: 'bg-[var(--accent)]', text: 'text-[var(--accent)]' }
}

export function SignupPage() {
  const { signup } = useAuth()
  const { setAuthState, triggerError } = useAuthMotion()
  const toast = useToast()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()

  const refs = {
    name: useRef(null),
    username: useRef(null),
    email: useRef(null),
    password: useRef(null),
    confirm: useRef(null),
  }
  const redirectTimerRef = useRef(null)

  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    confirm: '',
  })
  const [errors, setErrors] = useState({})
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
      () => navigate('/app', { replace: true }),
      reduceMotion ? 0 : 600
    )
  }

  const validateField = (field, values = form) => {
    const val = values[field]
    if (field === 'username') {
      const clean = val.trim()
      if (!USERNAME_RE.test(clean)) {
        return 'Username must be 3-24 characters using letters, numbers, underscore, or dot.'
      }
    } else if (field === 'email') {
      if (!EMAIL_RE.test(val.trim())) {
        return 'Please enter a valid email address.'
      }
    } else if (field === 'password') {
      if (val.length < 8 || val.length > 128) {
        return 'Password must be between 8 and 128 characters.'
      }
    } else if (field === 'confirm') {
      if (!val || val !== values.password) {
        return 'Passwords do not match.'
      }
    }
    return ''
  }

  const handleChange = (field) => (e) => {
    const next = { ...form, [field]: e.target.value }
    setForm(next)
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: validateField(field, next) }))
    }
    if (field === 'password' && errors.confirm) {
      setErrors((prev) => ({ ...prev, confirm: validateField('confirm', next) }))
    }
    if (serverError) setServerError('')
  }

  const handleFocus = () => {
    if (!succeeded) setAuthState('focused')
  }

  const handleBlur = (field) => () => {
    if (!succeeded && !submitting) setAuthState('idle')
    if (field === 'name') return
    const msg = validateField(field)
    if (msg) setErrors((prev) => ({ ...prev, [field]: msg }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting || succeeded) return
    setServerError('')

    const order = ['username', 'email', 'password', 'confirm']
    const nextErrors = {}
    for (const f of order) {
      const msg = validateField(f)
      if (msg) nextErrors[f] = msg
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      triggerError()
      const firstInvalid = order.find((f) => nextErrors[f])
      if (firstInvalid) refs[firstInvalid].current?.focus()
      return
    }

    setErrors({})
    setSubmitting(true)
    try {
      await signup({
        name: form.name.trim() || undefined,
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      })
      finishSuccess()
    } catch (err) {
      triggerError()
      if (err instanceof TypeError) {
        toast.error('Network error. Please check your connection and try again.')
      } else {
        const msg = err.message || 'Unable to create account.'
        const lower = msg.toLowerCase()
        if (lower.includes('username')) {
          setErrors((prev) => ({ ...prev, username: msg }))
          refs.username.current?.focus()
        } else if (lower.includes('email')) {
          setErrors((prev) => ({ ...prev, email: msg }))
          refs.email.current?.focus()
        } else {
          setServerError(msg)
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  const strength = passwordStrength(form.password)
  const validUsername = USERNAME_RE.test(form.username.trim())
  const validEmail = EMAIL_RE.test(form.email.trim())
  const validPassword = form.password.length >= 8 && form.password.length <= 128
  const validConfirm = Boolean(form.confirm) && form.confirm === form.password
  const validCount = [validUsername, validEmail, validPassword, validConfirm].filter(Boolean).length

  return (
    <div>
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="mb-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-3xl font-medium tracking-tight text-[#efeff3]">
            Make room for curiosity.
          </h1>
          <span className="shrink-0 text-xs font-medium text-[var(--accent)]">
            {validCount}/4
          </span>
        </div>
        <p className="mt-1.5 text-sm text-[#a4a4b2]">
          Start understanding your documents with DocuMind AI
        </p>
        {/* Subtle completion progress bar */}
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${(validCount / 4) * 100}%` }}
          />
        </div>
      </motion.div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <AuthField
          ref={refs.name}
          label="Full name (optional)"
          name="name"
          autoComplete="name"
          value={form.name}
          onFocus={handleFocus}
          onBlur={handleBlur('name')}
          onChange={handleChange('name')}
          valid={form.name.trim().length > 1}
        />

        <AuthField
          ref={refs.username}
          label="Username"
          name="username"
          autoComplete="username"
          value={form.username}
          onFocus={handleFocus}
          onBlur={handleBlur('username')}
          onChange={handleChange('username')}
          valid={validUsername && !errors.username}
          error={errors.username}
        />

        <AuthField
          ref={refs.email}
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onFocus={handleFocus}
          onBlur={handleBlur('email')}
          onChange={handleChange('email')}
          valid={validEmail && !errors.email}
          error={errors.email}
        />

        <div>
          <AuthField
            ref={refs.password}
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onFocus={handleFocus}
            onBlur={handleBlur('password')}
            onChange={handleChange('password')}
            valid={validPassword && !errors.password}
            error={errors.password}
          />
          {strength && (
            <div className="mt-2 space-y-1 px-0.5">
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((seg) => (
                  <div key={seg} className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        strength.segments >= seg ? `${strength.color} w-full` : 'w-0'
                      }`}
                    />
                  </div>
                ))}
              </div>
              <p className={`text-[11px] font-medium ${strength.text}`}>
                Password strength: {strength.label}
              </p>
            </div>
          )}
        </div>

        <AuthField
          ref={refs.confirm}
          label="Confirm password"
          name="confirm"
          type="password"
          autoComplete="new-password"
          value={form.confirm}
          onFocus={handleFocus}
          onBlur={handleBlur('confirm')}
          onChange={handleChange('confirm')}
          valid={validConfirm && !errors.confirm}
          error={errors.confirm}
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
          Create account
          <ChevronRight className="h-4 w-4" />
        </AuthSubmitButton>
      </form>

      <GoogleSignInSection redirectTo="/app" onSuccess={finishSuccess} />

      <p className="mt-5 text-center text-xs text-[#a4a4b2]">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-medium text-[var(--accent)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded px-1"
        >
          Log in
        </Link>
      </p>
    </div>
  )
}
