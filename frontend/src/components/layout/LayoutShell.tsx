'use client'
import { usePathname, useRouter } from 'next/navigation'
import Sidebar from './Sidebar'
import { useAuth } from '@/context/AuthContext'

const AUTH_ROUTES = ['/auth', '/auth/verify', '/auth/reset', '/auth/forgot']

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname  = usePathname()
  const router    = useRouter()
  const { user, loading } = useAuth()

  const isAuthPage = AUTH_ROUTES.some(r => pathname.startsWith(r))

  // If logged in user visits /auth, send them to home
  if (!loading && user && isAuthPage) {
    router.replace('/')
    return null
  }

  // Auth pages: no sidebar
  if (isAuthPage) return <>{children}</>

  // All app pages: sidebar + main
  return (
    <div style={{ display: 'flex', height: '100vh', width: '100%', overflow: 'hidden' }}>
      <Sidebar />
      <main style={{ flex: 1, minWidth: 0, width: '100%', height: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {children}
      </main>
    </div>
  )
}
