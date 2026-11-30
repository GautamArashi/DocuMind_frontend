import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { AuthShell } from './components/auth/AuthShell'
import { ErrorBoundary, ServerHealthBanner, Spinner, ToastProvider, useToast } from './components/ui'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import { AppPage } from './pages/AppPage'
import { DevUiPage } from './pages/DevUiPage'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { NotebooksHomePage } from './pages/NotebooksHomePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProfilePage } from './pages/ProfilePage'
import { SignupPage } from './pages/SignupPage'

const ROUTE_TITLES = {
  '/': 'DocuMind AI — Understand Your Documents',
  '/app': 'My notebooks - DocuMind AI',
  '/profile': 'Profile - DocuMind AI',
  '/login': 'Log in - DocuMind AI',
  '/signup': 'Sign up - DocuMind AI',
  '/dev-ui': 'UI Foundations - DocuMind AI',
}

function AmbientBackground() {
  const reduceMotion = useReducedMotion()
  const { scrollY } = useScroll()
  const orb1Y = useTransform(scrollY, [0, 800], [0, -60])
  const orb2Y = useTransform(scrollY, [0, 800], [0, 80])

  const mouseX = useMotionValue(-300)
  const mouseY = useMotionValue(-300)
  const glowX = useSpring(mouseX, { stiffness: 90, damping: 24 })
  const glowY = useSpring(mouseY, { stiffness: 90, damping: 24 })

  useEffect(() => {
    if (reduceMotion) return undefined
    if (window.matchMedia('(pointer: coarse)').matches) return undefined
    const onMove = (e) => {
      mouseX.set(e.clientX - 190)
      mouseY.set(e.clientY - 190)
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMove)
  }, [mouseX, mouseY, reduceMotion])

  return (
    <div className="app-orbs pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      <motion.div
        style={reduceMotion ? undefined : { y: orb1Y }}
        className="absolute -left-40 -top-64 h-[620px] w-[780px] rounded-full bg-[var(--accent)] opacity-[0.07] blur-[150px]"
      />
      <motion.div
        style={reduceMotion ? undefined : { y: orb2Y }}
        className="absolute -right-60 top-[600px] h-[600px] w-[600px] rounded-full bg-[#d99b74] opacity-[0.055] blur-[150px]"
      />
      <div className="absolute left-1/2 top-80 h-96 w-96 rounded-full bg-cyan-300 opacity-[0.025] blur-[120px]" />
      {!reduceMotion && (
        <motion.div
          style={{ x: glowX, y: glowY }}
          className="hidden md:block h-[380px] w-[380px] rounded-full bg-[var(--accent)] opacity-[0.045] blur-[120px]"
        />
      )}
    </div>
  )
}

function RouteEffects() {
  const { pathname } = useLocation()
  const { logout } = useAuth()
  const toast = useToast()

  useEffect(() => {
    if (!pathname.startsWith('/notebook/')) {
      document.title = ROUTE_TITLES[pathname] || 'DocuMind AI'
    }
  }, [pathname])

  useEffect(() => {
    const onExpired = () => {
      toast.error('Your session expired. Please log in again.')
      logout()
    }
    window.addEventListener('documind:session-expired', onExpired)
    return () => window.removeEventListener('documind:session-expired', onExpired)
  }, [logout, toast])

  return null
}

function FullPageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Spinner size="lg" />
    </div>
  )
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageLoader />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  return <ErrorBoundary key={location.pathname}>{children}</ErrorBoundary>
}

function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageLoader />
  if (user) return <Navigate to="/app" replace />
  return <ErrorBoundary key={location.pathname}>{children}</ErrorBoundary>
}

function AnimatedRoutes() {
  const location = useLocation()
  const reduceMotion = useReducedMotion()
  const transitionKey =
    location.pathname === '/login' || location.pathname === '/signup' ? 'auth' : location.pathname

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={transitionKey}
        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
      >
        <Routes location={location}>
          <Route
            path="/"
            element={
              <ErrorBoundary>
                <LandingPage />
              </ErrorBoundary>
            }
          />
          <Route
            element={
              <PublicOnlyRoute>
                <AuthShell />
              </PublicOnlyRoute>
            }
          >
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
          </Route>
          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <NotebooksHomePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notebook/:id"
            element={
              <ProtectedRoute>
                <AppPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          {import.meta.env.DEV && (
            <Route
              path="/dev-ui"
              element={
                <ErrorBoundary>
                  <DevUiPage />
                </ErrorBoundary>
              }
            />
          )}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <BrowserRouter>
          <AuthProvider>
            <ToastProvider>
              <RouteEffects />
              <ServerHealthBanner />
              <AmbientBackground />
              <div className="relative">
                <AnimatedRoutes />
              </div>
            </ToastProvider>
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </ErrorBoundary>
  )
}
