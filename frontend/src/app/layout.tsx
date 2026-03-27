import type { Metadata } from 'next'
import '../styles/globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import LayoutShell from '@/components/layout/LayoutShell'
import { AuthProvider } from '@/context/AuthContext'

export const metadata: Metadata = {
  title: 'StudyAI — Your AI Study Companion',
  description: 'Upload your slides and study smarter with AI-powered summaries, practice questions, and chat.',
  keywords: ['study', 'AI', 'education', 'exam prep', 'practice questions', 'LAMLA'],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <ThemeProvider>
            <LayoutShell>{children}</LayoutShell>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  )
}