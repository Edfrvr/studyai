import type {
  UploadResponse, ChatMessage, ChatResponse,
  LamlaLevel, LamlaResponse,
  QuestionType, DifficultyLevel, PracticeResponse,
} from '@/types'
import { supabase } from '@/lib/supabase'

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

async function authHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`
  }
  return headers
}

async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = await authHeaders()
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { ...headers, ...(options.headers as Record<string, string> || {}) },
  })
  if (!res.ok) {
    if (res.status === 401) {
      const { data } = await supabase.auth.refreshSession()
      if (data.session) {
        const retryHeaders = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${data.session.access_token}` }
        const retry = await fetch(`${BASE}${path}`, {
          ...options,
          headers: { ...retryHeaders, ...(options.headers as Record<string, string> || {}) },
        })
        if (retry.ok) return retry
      }
      window.location.href = '/auth?mode=login'
      throw new Error('Session expired')
    }
    const body = await res.json().catch(() => ({}))
    throw new Error(body.detail || `Request failed: ${res.status}`)
  }
  return res
}

export async function uploadSlides(file: File): Promise<UploadResponse> {
  const { data: { session } } = await supabase.auth.getSession()
  const headers: Record<string, string> = {}
  if (session?.access_token) {
    headers['Authorization'] = `Bearer ${session.access_token}`
  }
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${BASE}/api/upload/slides`, { method: 'POST', headers, body: form })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.detail || 'Upload failed')
  }
  return res.json()
}

export async function sendChatMessage(session_id: string, message: string, history: ChatMessage[]): Promise<ChatResponse> {
  const res = await apiFetch('/api/chat/message', { method: 'POST', body: JSON.stringify({ session_id, message, history }) })
  return res.json()
}

export async function streamChatMessage(
  session_id: string,
  message: string,
  history: ChatMessage[],
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (err: string) => void,
): Promise<void> {
  const headers = await authHeaders()
  try {
    const res = await fetch(`${BASE}/api/chat/message/stream`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ session_id, message, history }),
    })
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      onError(body.detail || 'Request failed')
      return
    }
    const reader = res.body?.getReader()
    const decoder = new TextDecoder()
    if (!reader) { onError('No stream'); return }

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      const text = decoder.decode(value)
      const lines = text.split('\n')
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6)
          if (data === '[DONE]') { onDone(); return }
          onChunk(data)
        }
      }
    }
    onDone()
  } catch (e: any) {
    onError(e.message || 'Stream failed')
  }
}

export async function getLamlaSummary(params: { session_id?: string; topic?: string; level: LamlaLevel }): Promise<LamlaResponse> {
  const res = await apiFetch('/api/lamla/summarize', { method: 'POST', body: JSON.stringify(params) })
  return res.json()
}

export async function generateQuestions(params: { session_id?: string; topic?: string; question_types: QuestionType[]; difficulty: DifficultyLevel; num_questions: number }): Promise<PracticeResponse> {
  const res = await apiFetch('/api/practice/generate', { method: 'POST', body: JSON.stringify(params) })
  return res.json()
}

export async function getSlidePages(sessionId: string): Promise<{ pages: { page: number; text: string }[] }> {
  const res = await apiFetch(`/api/upload/pages/${sessionId}`)
  return res.json()
}

export function getFileUrl(sessionId: string): string {
  return `${BASE}/api/upload/file/${sessionId}`
}
