import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  FileText,
  HelpCircle,
  KeyRound,
  LogOut,
  Shield,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react'
import { Badge, Button, GlassCard, Input, Modal, Skeleton, useToast } from '../components/ui'
import { AppPillNav } from '../components/workspace/AppPillNav'
import { AvatarMenu } from '../components/workspace/AvatarMenu'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { del, get, patch, post, setToken } from '../lib/api'

const USERNAME_RE = /^[A-Za-z0-9_.]{3,24}$/
const LANG_KEY = 'documind_language'

const LANGUAGES = [
  { value: 'auto', label: 'Auto' },
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
]

function passwordStrength(pw) {
  if (!pw) return null
  let score = 0
  if (pw.length >= 8) score += 1
  if (pw.length >= 12) score += 1
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1
  if (/\d/.test(pw)) score += 1
  if (/[^A-Za-z0-9]/.test(pw)) score += 1

  if (pw.length < 8 || score <= 2) {
    return { label: 'Weak', color: 'bg-rose-400', text: 'text-rose-300', pct: 'w-1/3' }
  }
  if (score === 3) {
    return { label: 'Okay', color: 'bg-amber-400', text: 'text-amber-300', pct: 'w-2/3' }
  }
  return { label: 'Strong', color: 'bg-emerald-400', text: 'text-emerald-300', pct: 'w-full' }
}

function getInitials(user) {
  const base = (user?.name || user?.username || user?.email || 'U').trim()
  const parts = base.split(/\s+/)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return base.slice(0, 2).toUpperCase()
}

function formatJoined(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

function readBestQuizScore(userId) {
  if (!userId) return '-'
  try {
    const raw = JSON.parse(localStorage.getItem(`documind_quiz_scores_${userId}`) || '{}')
    if (!raw || typeof raw !== 'object') return '-'
    let best = null
    let bestRatio = -1
    for (const entry of Object.values(raw)) {
      if (!entry || !entry.total || entry.total <= 0) continue
      const ratio = entry.score / entry.total
      if (ratio > bestRatio) {
        bestRatio = ratio
        best = entry
      }
    }
    if (!best) return '-'
    const pct = Math.round((best.score / best.total) * 100)
    return `${best.score}/${best.total} (${pct}%)`
  } catch {
    return '-'
  }
}

function clearUserLocalData(userId) {
  if (!userId) return
  localStorage.removeItem(`documind_chat_${userId}`)
  localStorage.removeItem(`documind_quiz_scores_${userId}`)
  localStorage.removeItem(`documind_selected_${userId}`)
}

export function ProfilePage() {
  const { user, logout, updateUser } = useAuth()
  const { theme, setTheme, toggleTheme } = useTheme()
  const toast = useToast()
  const navigate = useNavigate()

  const [avatarFailed, setAvatarFailed] = useState(false)

  // Stats
  const [stats, setStats] = useState(null)
  const [loadingStats, setLoadingStats] = useState(true)
  const [statsError, setStatsError] = useState('')
  const [bestQuizScore, setBestQuizScore] = useState(() => readBestQuizScore(user?.id))

  // Edit profile
  const [name, setName] = useState(user?.name || '')
  const [username, setUsername] = useState(user?.username || '')
  const [profileErrors, setProfileErrors] = useState({})
  const [savingProfile, setSavingProfile] = useState(false)

  // Security / Password
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwErrors, setPwErrors] = useState({})
  const [savingPassword, setSavingPassword] = useState(false)

  // Preferences
  const [language, setLanguage] = useState(() => {
    const saved = localStorage.getItem(LANG_KEY)
    return saved === 'en' || saved === 'hi' || saved === 'auto' ? saved : 'auto'
  })
  const [clearLocalOpen, setClearLocalOpen] = useState(false)

  // Delete account
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deletingAccount, setDeletingAccount] = useState(false)

  useEffect(() => {
    setAvatarFailed(false)
    setName(user?.name || '')
    setUsername(user?.username || '')
    setBestQuizScore(readBestQuizScore(user?.id))
  }, [user])

  const loadStats = useCallback(async () => {
    if (!user?.id) return
    setLoadingStats(true)
    setStatsError('')
    try {
      const data = await get('/api/me/stats')
      setStats(data)
    } catch (err) {
      setStatsError(err?.message || 'Could not load usage stats.')
    } finally {
      setLoadingStats(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  const trimmedName = name.trim()
  const trimmedUsername = username.trim()
  const profileDirty =
    trimmedName !== (user?.name || '').trim() || trimmedUsername !== (user?.username || '').trim()

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    const nextErrors = {}
    if (!USERNAME_RE.test(trimmedUsername)) {
      nextErrors.username =
        'Username must be 3-24 characters using letters, numbers, underscore, or dot.'
    }
    if (trimmedName.length > 80) {
      nextErrors.name = 'Name must be 80 characters or fewer.'
    }
    setProfileErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0 || !profileDirty) return

    setSavingProfile(true)
    try {
      const updated = await patch('/api/me', {
        name: trimmedName,
        username: trimmedUsername,
      })
      updateUser(updated)
      toast.success('Profile updated.')
    } catch (err) {
      if (err?.status === 409) {
        setProfileErrors({ username: err.message || 'That username is already taken.' })
      } else {
        toast.error(err?.message || 'Could not update profile.')
      }
    } finally {
      setSavingProfile(false)
    }
  }

  const strength = passwordStrength(newPassword)

  const handleSavePassword = async (e) => {
    e.preventDefault()
    const nextErrors = {}
    if (user?.has_password && !currentPassword) {
      nextErrors.current = 'Please enter your current password.'
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      nextErrors.newPassword = 'Password must be between 8 and 128 characters.'
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirm = 'Passwords do not match.'
    }
    setPwErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSavingPassword(true)
    try {
      await post(
        '/api/me/password',
        {
          current: user?.has_password ? currentPassword : '',
          new: newPassword,
        },
        { skipAuthRedirect: true }
      )
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPwErrors({})
      if (user && !user.has_password) {
        updateUser({ ...user, has_password: true })
      }
      toast.success(user?.has_password ? 'Password updated.' : 'Password added to your account.')
    } catch (err) {
      if (err?.status === 401) {
        setPwErrors({ current: 'Current password is incorrect' })
      } else {
        toast.error(err?.message || 'Could not update password.')
      }
    } finally {
      setSavingPassword(false)
    }
  }

  const handleLanguageChange = (lang) => {
    setLanguage(lang)
    localStorage.setItem(LANG_KEY, lang)
    toast.success('Default language updated.')
  }

  const handleClearLocalData = () => {
    clearUserLocalData(user?.id)
    setBestQuizScore('-')
    setClearLocalOpen(false)
    toast.success('Local chat history and quiz scores cleared.')
  }

  const handleDeleteAccount = async (e) => {
    e.preventDefault()
    if (!user?.username || deleteConfirmText.trim() !== user.username || deletingAccount) return
    setDeletingAccount(true)
    try {
      await del('/api/me')
      clearUserLocalData(user.id)
      setToken(null)
      updateUser(null)
      setDeleteOpen(false)
      toast.success('Your account has been permanently deleted.')
      navigate('/signup', { replace: true })
    } catch (err) {
      toast.error(err?.message || 'Could not delete account.')
    } finally {
      setDeletingAccount(false)
    }
  }

  const joinedLabel = formatJoined(user?.created_at)

  return (
    <div className="mx-auto min-h-screen max-w-[1600px] px-4 py-5 pb-16 md:px-8 lg:px-12">
      {/* Pill Top Navigation */}
      <header className="glass relative z-50 mb-8 flex min-h-20 flex-wrap items-center justify-between gap-2 !rounded-[32px] px-4 py-3 md:!rounded-full md:px-6">
        <div className="flex items-center gap-3">
          <Link
            to="/app"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-medium text-[#efeff3] transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to notebooks
          </Link>
          <h1 className="text-lg font-semibold text-[#efeff3] lg:hidden">Profile</h1>
        </div>

        <AppPillNav />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'Lime' ? 'Violet' : 'Lime'} theme`}
            title={`${theme} theme`}
            className="inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-slate-300 transition hover:bg-white/5 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Sun className="h-5 w-5" />
          </button>
          <AvatarMenu />
        </div>
      </header>

      <div className="mx-auto w-full max-w-[880px] space-y-5">

        {/* 1. Identity card */}
        <GlassCard strong className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-br from-violet-500 to-indigo-500 text-xl font-bold text-white shadow-lg shadow-violet-500/25">
                {user?.avatar_url && !avatarFailed ? (
                  <img
                    src={user.avatar_url}
                    alt={user.name || user.username}
                    onError={() => setAvatarFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(user)
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <h2 className="truncate text-lg font-bold text-[#f4f2ff]">
                  {user?.name || user?.username || 'DocuMind User'}
                </h2>
                <p className="truncate text-xs text-[#c4b5fd]">
                  @{user?.username} · <span className="text-[#a9a3c9]">{user?.email}</span>
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {joinedLabel && (
                    <span className="text-xs text-[#a9a3c9]">Joined {joinedLabel}</span>
                  )}
                  {user?.google_linked && (
                    <Badge tone="violet" icon={CheckCircle2}>
                      Google linked
                    </Badge>
                  )}
                  {user?.has_password && (
                    <Badge tone="success" icon={KeyRound}>
                      Password set
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* 2. Stats */}
        <section aria-label="Account statistics">
          {statsError ? (
            <GlassCard className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div className="flex items-center gap-2.5 text-sm text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
                <span>{statsError}</span>
              </div>
              <Button variant="secondary" size="sm" onClick={loadStats}>
                Retry
              </Button>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                { label: 'Notebooks', value: stats?.notebooks ?? 0, icon: BookOpen, color: 'text-sky-300' },
                { label: 'Sources', value: stats?.sources ?? 0, icon: BookOpen, color: 'text-violet-300' },
                { label: 'Quizzes created', value: stats?.quizzes ?? 0, icon: HelpCircle, color: 'text-indigo-300' },
                { label: 'Studio outputs', value: stats?.studio_items ?? 0, icon: FileText, color: 'text-emerald-300' },
                { label: 'Best quiz score', value: bestQuizScore, icon: Award, color: 'text-amber-300', isLocal: true },
              ].map((tile) => {
                const Icon = tile.icon
                return (
                  <GlassCard key={tile.label} className="p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#a9a3c9]">{tile.label}</span>
                      <Icon className={`h-4 w-4 ${tile.color}`} />
                    </div>
                    {loadingStats && !tile.isLocal ? (
                      <Skeleton className="mt-2 h-7 w-14" />
                    ) : (
                      <p className="mt-2 truncate text-xl font-bold text-[#f4f2ff]">
                        {tile.value}
                      </p>
                    )}
                  </GlassCard>
                )
              })}
            </div>
          )}
        </section>

        {/* 3. Edit profile */}
        <GlassCard className="p-5 sm:p-6">
          <h2 className="text-base font-semibold text-[#f4f2ff]">Edit profile</h2>
          <p className="mt-1 text-xs text-[#a9a3c9]">
            Update your display name and unique username.
          </p>
          <form onSubmit={handleSaveProfile} className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              label="Name"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (profileErrors.name) setProfileErrors((p) => ({ ...p, name: '' }))
              }}
              placeholder="Your name"
              error={profileErrors.name}
              maxLength={80}
            />
            <Input
              label="Username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value)
                if (profileErrors.username) setProfileErrors((p) => ({ ...p, username: '' }))
              }}
              placeholder="username"
              error={profileErrors.username}
              maxLength={24}
            />
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" loading={savingProfile} disabled={!profileDirty || savingProfile}>
                Save changes
              </Button>
            </div>
          </form>
        </GlassCard>

        {/* 4. Security */}
        <GlassCard className="p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Shield className="h-4.5 w-4.5 text-[#c4b5fd]" />
            <h2 className="text-base font-semibold text-[#f4f2ff]">
              {user?.has_password ? 'Change password' : 'Set a password'}
            </h2>
          </div>
          {!user?.has_password && (
            <p className="mt-1 text-xs text-[#a9a3c9]">
              You signed in with Google. Add a password to also log in with your email or username
            </p>
          )}
          <form onSubmit={handleSavePassword} className="mt-4 space-y-4 max-w-md">
            {user?.has_password && (
              <Input
                label="Current password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value)
                  if (pwErrors.current) setPwErrors((p) => ({ ...p, current: '' }))
                }}
                error={pwErrors.current}
              />
            )}
            <div>
              <Input
                label="New password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value)
                  if (pwErrors.newPassword) setPwErrors((p) => ({ ...p, newPassword: '' }))
                }}
                error={pwErrors.newPassword}
              />
              {strength && (
                <div className="mt-2 space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div className={`h-full rounded-full transition-all ${strength.color} ${strength.pct}`} />
                  </div>
                  <p className={`text-[11px] font-medium ${strength.text}`}>
                    Strength: {strength.label}
                  </p>
                </div>
              )}
            </div>
            <Input
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value)
                if (pwErrors.confirm) setPwErrors((p) => ({ ...p, confirm: '' }))
              }}
              error={pwErrors.confirm}
            />
            <div>
              <Button type="submit" loading={savingPassword}>
                {user?.has_password ? 'Update password' : 'Set password'}
              </Button>
            </div>
          </form>
        </GlassCard>

        {/* 5. Preferences */}
        <GlassCard className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4.5 w-4.5 text-[#c4b5fd]" />
            <h2 className="text-base font-semibold text-[#f4f2ff]">Preferences</h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[#f4f2ff]">Accent theme</p>
              <p className="text-xs text-[#a9a3c9]">
                Choose between Lime (default) and Violet.
              </p>
            </div>
            <div
              role="group"
              aria-label="Accent theme"
              className="inline-flex rounded-xl border border-white/12 bg-white/5 p-0.5 self-start sm:self-auto"
            >
              {['Lime', 'Violet'].map((t) => {
                const active = theme === t
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setTheme(t)
                      toast.success(`Theme set to ${t}.`)
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                        : 'text-[#a9a3c9] hover:text-[#f4f2ff]'
                    }`}
                  >
                    {t}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="border-t border-white/10 pt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[#f4f2ff]">Default response language</p>
              <p className="text-xs text-[#a9a3c9]">
                Used for AI chat replies and newly created Studio outputs.
              </p>
            </div>
            <div
              role="group"
              aria-label="Default language"
              className="inline-flex rounded-xl border border-white/12 bg-white/5 p-0.5 self-start sm:self-auto"
            >
              {LANGUAGES.map((l) => {
                const active = language === l.value
                return (
                  <button
                    key={l.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleLanguageChange(l.value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-violet-500 to-indigo-500 text-white'
                        : 'text-[#a9a3c9] hover:text-[#f4f2ff]'
                    }`}
                  >
                    {l.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="border-t border-white/10 pt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[#f4f2ff]">Local browser data</p>
              <p className="text-xs text-[#a9a3c9]">
                Remove locally stored chat history, source selection, and quiz best scores on this device.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="self-start sm:self-auto"
              onClick={() => setClearLocalOpen(true)}
            >
              Clear local data
            </Button>
          </div>
        </GlassCard>

        {/* 6. Danger zone */}
        <GlassCard className="border-rose-400/30 bg-rose-500/8 p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-rose-200">Danger zone</h2>
              <p className="text-xs text-rose-200/80">
                Permanently delete your account and all uploaded sources, chats, quizzes, and Studio outputs.
              </p>
            </div>
            <Button
              variant="danger"
              size="sm"
              className="self-start sm:self-auto shrink-0"
              onClick={() => {
                setDeleteConfirmText('')
                setDeleteOpen(true)
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete account
            </Button>
          </div>
        </GlassCard>
      </div>

      {/* Clear local data confirm modal */}
      <Modal
        open={clearLocalOpen}
        onClose={() => setClearLocalOpen(false)}
        title="Clear local data?"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#a9a3c9]">
            This clears your locally stored chat history, selected sources, and quiz best scores on this browser. Your uploaded sources and Studio outputs on the server will not be affected.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setClearLocalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleClearLocalData}>
              Clear local data
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete account confirm modal */}
      <Modal
        open={deleteOpen}
        onClose={() => !deletingAccount && setDeleteOpen(false)}
        title="Delete your account?"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <p className="text-sm text-[#a9a3c9]">
            This action is permanent. All of your sources, chats, quizzes, and Studio outputs will be permanently deleted.
          </p>
          <Input
            label={`Type "${user?.username || ''}" to confirm`}
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder={user?.username || ''}
            autoComplete="off"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={deletingAccount}
              onClick={() => setDeleteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              loading={deletingAccount}
              disabled={!user?.username || deleteConfirmText.trim() !== user.username}
            >
              Delete account
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
