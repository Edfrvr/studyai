'use client'

import { createContext, useContext, useEffect, useState } from 'react'

type ThemeContextType = {
  theme: string
  setTheme: (theme: string) => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState('theme-dark')

  useEffect(() => {
    const saved = localStorage.getItem('studyai-theme')
    const initial = saved || 'theme-dark'

    setThemeState(initial)
    document.documentElement.className = initial
  }, [])

  const setTheme = (newTheme: string) => {
    setThemeState(newTheme)
    document.documentElement.className = newTheme
    localStorage.setItem('studyai-theme', newTheme)
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)

  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider')
  }

  return context
}