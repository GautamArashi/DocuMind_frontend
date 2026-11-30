import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const THEME_KEY = 'documind_theme'
const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY)
    return saved === 'Violet' ? 'Violet' : 'Lime'
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  const setTheme = useCallback((next) => {
    setThemeState(next === 'Violet' ? 'Violet' : 'Lime')
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'Lime' ? 'Violet' : 'Lime'))
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider')
  }
  return ctx
}
