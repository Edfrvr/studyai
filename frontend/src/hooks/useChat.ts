import { useState, useCallback, useEffect, useRef } from 'react'
import { sendChatMessage, streamChatMessage } from '@/lib/api'
import { loadMemory, buildMemoryPrompt, hasMemory } from '@/lib/memory'
import {
  getChat, addMessage, updateLastAssistantMessage, updateChat,
  generateId,
} from '@/lib/chatStorage'
import { upsertSession } from '@/lib/sessions'
import type { ChatMessage, ChatResponse } from '@/types'

export interface ChatEntry {
  id: string
  message: ChatMessage
  sources?: string[]
  isStreaming?: boolean
  timestamp?: string
}

export function useChat(chatId: string | null) {
  const [entries, setEntries]   = useState<ChatEntry[]>([])
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const chunkBuffer = useRef('')
  const lastSaved   = useRef(0)

  // Load messages from storage when chatId changes
  useEffect(() => {
    if (!chatId) { setEntries([]); return }
    const chat = getChat(chatId)
    if (!chat) { setEntries([]); return }
    setEntries(chat.messages.map(m => ({
      id: m.id,
      message: { role: m.role, content: m.content },
      sources: m.sources,
      timestamp: m.timestamp,
    })))
  }, [chatId])

  const getMemoryHistory = (): ChatMessage[] => {
    const mem = loadMemory()
    if (!hasMemory(mem)) return []
    const prompt = buildMemoryPrompt(mem)
    return [
      { role: 'user',      content: `Before we start, here's what you know about me: ${prompt}` },
      { role: 'assistant', content: `Got it${mem.name ? `, ${mem.name}` : ''}! I'll keep all of that in mind.` },
    ]
  }

  const send = useCallback(async (text: string, primarySessionId?: string) => {
    if (loading || !chatId) return
    setError(null)
    chunkBuffer.current = ''
    lastSaved.current = 0

    const userTimestamp = new Date().toISOString()
    const aiTimestamp   = new Date().toISOString()
    const userId = generateId('msg')
    const aiId   = generateId('msg')

    const userMsg: ChatMessage = { role: 'user', content: text }

    // Snapshot entries before adding new ones (for history)
    const historySnapshot = entries.slice(-14).map(e => e.message)

    setEntries(prev => [
      ...prev,
      { id: userId, message: userMsg, timestamp: userTimestamp },
      { id: aiId, message: { role: 'assistant', content: '' }, isStreaming: true, timestamp: aiTimestamp },
    ])

    // Persist user message
    addMessage(chatId, { id: userId, role: 'user', content: text, timestamp: userTimestamp })
    // Persist empty assistant placeholder
    addMessage(chatId, { id: aiId, role: 'assistant', content: '', timestamp: aiTimestamp })

    setLoading(true)

    const chat = getChat(chatId)
    const sid = primarySessionId !== undefined
      ? primarySessionId
      : (chat?.attachments.find(a => a.type === 'view')?.sessionId ?? '')

    const memHistory = getMemoryHistory()
    const fullHistory: ChatMessage[] = [...memHistory, ...historySnapshot, userMsg]

    let fullContent = ''

    const saveChunk = (force = false) => {
      const now = fullContent.length
      if (force || now - lastSaved.current >= 100) {
        updateLastAssistantMessage(chatId, fullContent)
        lastSaved.current = now
      }
    }

    try {
      await streamChatMessage(
        sid, text, fullHistory,
        // onChunk
        (chunk) => {
          fullContent += chunk
          chunkBuffer.current = fullContent
          setEntries(prev => {
            const updated = [...prev]
            const last = updated[updated.length - 1]
            if (last?.message.role === 'assistant') {
              updated[updated.length - 1] = {
                ...last,
                message: { role: 'assistant', content: fullContent },
                isStreaming: true,
              }
            }
            return updated
          })
          saveChunk()
          window.dispatchEvent(new Event('chat-scroll'))
        },
        // onDone
        () => {
          saveChunk(true)
          setEntries(prev => {
            const updated = [...prev]
            const last = updated[updated.length - 1]
            if (last?.message.role === 'assistant') {
              updated[updated.length - 1] = { ...last, isStreaming: false }
            }
            return updated
          })
          setLoading(false)
          upsertSession({ name: chat?.title || 'Chat', messageCount: entries.length + 2, type: 'chat' })
        },
        // onError — fallback to non-streaming
        async () => {
          try {
            const res: ChatResponse = await sendChatMessage(sid, text, fullHistory)
            fullContent = res.answer
            updateLastAssistantMessage(chatId, res.answer, res.sources)
            setEntries(prev => {
              const updated = [...prev]
              const last = updated[updated.length - 1]
              if (last?.message.role === 'assistant') {
                updated[updated.length - 1] = {
                  ...last,
                  message: { role: 'assistant', content: res.answer },
                  sources: res.sources,
                  isStreaming: false,
                }
              }
              return updated
            })
          } catch (e: any) {
            setError(e?.message || 'Something went wrong')
            setEntries(prev => prev.slice(0, -2))
          }
          setLoading(false)
        }
      )
    } catch (e: any) {
      setError(e?.message || 'Something went wrong')
      setLoading(false)
    }
  }, [chatId, loading, entries])

  const sendWithDisplay = useCallback(async (aiMsg: string, displayMsg: string, primarySessionId?: string) => {
    if (loading || !chatId) return
    setError(null)
    chunkBuffer.current = ''
    lastSaved.current = 0

    const userTimestamp = new Date().toISOString()
    const aiTimestamp   = new Date().toISOString()
    const userId = generateId('msg')
    const aiId   = generateId('msg')

    const userMessage: ChatMessage = { role: 'user', content: displayMsg }
    const historySnapshot = entries.slice(-14).map(e => e.message)

    setEntries(prev => [
      ...prev,
      { id: userId, message: userMessage, timestamp: userTimestamp },
      { id: aiId, message: { role: 'assistant', content: '' }, isStreaming: true, timestamp: aiTimestamp },
    ])

    addMessage(chatId, { id: userId, role: 'user', content: displayMsg, timestamp: userTimestamp })
    addMessage(chatId, { id: aiId, role: 'assistant', content: '', timestamp: aiTimestamp })

    setLoading(true)

    const chat = getChat(chatId)
    const sid = primarySessionId !== undefined
      ? primarySessionId
      : (chat?.attachments.find(a => a.type === 'view')?.sessionId ?? '')

    const memHistory = getMemoryHistory()
    const fullHistory: ChatMessage[] = [...memHistory, ...historySnapshot, userMessage]

    let fullContent = ''

    const saveChunk = (force = false) => {
      const now = fullContent.length
      if (force || now - lastSaved.current >= 100) {
        updateLastAssistantMessage(chatId, fullContent)
        lastSaved.current = now
      }
    }

    try {
      await streamChatMessage(
        sid, aiMsg, fullHistory,
        (chunk) => {
          fullContent += chunk
          setEntries(prev => {
            const updated = [...prev]
            const last = updated[updated.length - 1]
            if (last?.message.role === 'assistant') {
              updated[updated.length - 1] = {
                ...last,
                message: { role: 'assistant', content: fullContent },
                isStreaming: true,
              }
            }
            return updated
          })
          saveChunk()
          window.dispatchEvent(new Event('chat-scroll'))
        },
        () => {
          saveChunk(true)
          setEntries(prev => {
            const updated = [...prev]
            const last = updated[updated.length - 1]
            if (last?.message.role === 'assistant') {
              updated[updated.length - 1] = { ...last, isStreaming: false }
            }
            return updated
          })
          setLoading(false)
        },
        async () => {
          try {
            const res = await sendChatMessage(sid, aiMsg, fullHistory)
            fullContent = res.answer
            updateLastAssistantMessage(chatId, res.answer, res.sources)
            setEntries(prev => {
              const updated = [...prev]
              const last = updated[updated.length - 1]
              if (last?.message.role === 'assistant') {
                updated[updated.length - 1] = {
                  ...last,
                  message: { role: 'assistant', content: res.answer },
                  sources: res.sources,
                  isStreaming: false,
                }
              }
              return updated
            })
          } catch (e: any) {
            setError(e?.message || 'Something went wrong')
            setEntries(prev => prev.slice(0, -2))
          }
          setLoading(false)
        }
      )
    } catch (e: any) {
      setError(e?.message || 'Something went wrong')
      setLoading(false)
    }
  }, [chatId, loading, entries])

  const regenerate = useCallback(async () => {
    if (loading || !chatId) return
    // Find last user message
    const lastUserIdx = [...entries].reverse().findIndex(e => e.message.role === 'user')
    if (lastUserIdx === -1) return
    const actualIdx = entries.length - 1 - lastUserIdx
    const lastUserMsg = entries[actualIdx].message.content

    // Trim entries to after last user message
    setEntries(prev => prev.slice(0, actualIdx + 1))

    // Remove last assistant message from storage
    const chat = getChat(chatId)
    if (chat) {
      const msgs = chat.messages
      const lastAssistantIdx = [...msgs].reverse().findIndex(m => m.role === 'assistant')
      if (lastAssistantIdx !== -1) {
        const cutIdx = msgs.length - lastAssistantIdx - 1
        updateChat(chatId, { messages: msgs.slice(0, cutIdx) })
      }
    }

    // Re-send
    send(lastUserMsg)
  }, [chatId, loading, entries, send])

  const reset = useCallback(() => {
    setEntries([])
    setError(null)
  }, [])

  return { entries, loading, error, send, sendWithDisplay, regenerate, reset }
}
