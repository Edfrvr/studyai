import { useState } from 'react'
import { uploadSlides } from '@/lib/api'
import type { Session } from '@/types'

export function useUpload() {
  const [file, setFile]           = useState<File | null>(null)
  const [session, setSession]     = useState<Session | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError]         = useState<string | null>(null)

  const handleUpload = async (selectedFile: File) => {
    setFile(selectedFile)
    setError(null)
    setUploading(true)
    try {
      const res = await uploadSlides(selectedFile)
      setSession({ session_id: res.session_id, filename: res.filename, total_pages: res.total_pages })
    } catch (e: any) {
      setError(e?.message || 'Upload failed. Please try again.')
      setFile(null)
    } finally {
      setUploading(false)
    }
  }

  const reset = () => {
    setFile(null)
    setSession(null)
    setError(null)
  }

  // Restore a session from saved chat data without re-uploading
  const restore = (sessionId: string, fileName: string) => {
    setSession({ session_id: sessionId, filename: fileName, total_pages: 0 })
    setFile(null)
    setError(null)
  }

  // Legacy alias
  const restoreSession = (s: { session_id: string; filename: string; total_pages: number }) => {
    setSession({ session_id: s.session_id, filename: s.filename, total_pages: s.total_pages })
    setError(null)
  }

  return { file, session, uploading, error, handleUpload, reset, restore, restoreSession }
}
