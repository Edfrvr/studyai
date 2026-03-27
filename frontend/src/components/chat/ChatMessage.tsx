'use client'
import React, { useState } from 'react'
import { Clipboard, Check, RefreshCw } from 'lucide-react'
import StreamingMessage from './StreamingMessage'
import DiagramCanvas from './DiagramCanvas'
import type { ChatMessage as Msg } from '@/types'

interface Props {
  message: Msg
  sources?: string[]
  isStreaming?: boolean
  isLast?: boolean
  timestamp?: string
  onRegenerate?: () => void
}

function formatTimestamp(ts?: string): string {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  if (sameDay) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function extractDiagram(content: string): { text: string; diagram: any | null } {
  const match = content.match(/<diagram>([\s\S]*?)<\/diagram>/)
  if (!match) return { text: content, diagram: null }
  try {
    const diagram = JSON.parse(match[1].trim())
    const text = content.replace(/<diagram>[\s\S]*?<\/diagram>/, '').trim()
    return { text, diagram }
  } catch { return { text: content, diagram: null } }
}

function AIMessage({ content, sources, isStreaming, isLast, timestamp, onRegenerate }: {
  content: string; sources?: string[]; isStreaming?: boolean; isLast?: boolean; timestamp?: string; onRegenerate?: () => void
}) {
  const [copied, setCopied] = useState(false)
  const [hovered, setHovered] = useState(false)
  const { text, diagram } = extractDiagram(content)
  const ts = formatTimestamp(timestamp)

  const handleCopy = () => {
    navigator.clipboard.writeText(content).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ display: 'flex', gap: '14px', alignItems: 'flex-start', padding: '16px 20px', maxWidth: '92%', position: 'relative' }}
    >
      {/* Accent line */}
      <div style={{
        width: '2px', minHeight: '20px', alignSelf: 'stretch', borderRadius: '2px',
        background: 'linear-gradient(180deg, var(--accent), color-mix(in srgb, var(--accent) 20%, transparent))',
        flexShrink: 0,
      }} />

      <div style={{ flex: 1, minWidth: 0, fontSize: '0.88rem', lineHeight: 1.7, color: 'var(--txt2)', letterSpacing: '0.01em' }}>
        <StreamingMessage content={text} isStreaming={!!isStreaming} />
        {!isStreaming && diagram && <DiagramCanvas data={diagram} />}

        {/* Sources */}
        {!isStreaming && sources && sources.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '8px' }}>
            {sources.map(s => (
              <span key={s} style={{ fontSize: '0.62rem', fontWeight: 500, background: 'color-mix(in srgb, var(--accent) 8%, transparent)', color: 'var(--accent)', borderRadius: '999px', padding: '2px 8px', letterSpacing: '0.02em' }}>
                {s}
              </span>
            ))}
          </div>
        )}

        {/* Timestamp */}
        {ts && (
          <div style={{ fontSize: '0.62rem', color: 'var(--txt3)', marginTop: '4px', opacity: hovered ? 0.7 : 0, transition: 'opacity 0.2s ease' }}>
            {ts}
          </div>
        )}

        {/* Regenerate */}
        {!isStreaming && isLast && onRegenerate && (
          <button
            onClick={onRegenerate}
            style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '8px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--txt3)', fontSize: '0.72rem', fontFamily: 'inherit', padding: 0, transition: 'color 0.15s' }}
            onMouseEnter={e => (e.currentTarget.style.color = 'var(--accent)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'var(--txt3)')}
          >
            <RefreshCw size={11} /> Regenerate
          </button>
        )}
      </div>

      {/* Copy button */}
      {!isStreaming && (
        <button
          onClick={handleCopy}
          style={{
            position: 'absolute', top: '14px', right: '12px',
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--txt3)', padding: '3px', display: 'flex',
            borderRadius: '5px', opacity: hovered ? 1 : 0,
            transition: 'opacity 0.15s, color 0.15s',
          }}
          title="Copy"
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--accent)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--txt3)')}
        >
          {copied ? <Check size={13} /> : <Clipboard size={13} />}
        </button>
      )}
    </div>
  )
}

function UserMessage({ content, timestamp }: { content: string; timestamp?: string }) {
  const [hovered, setHovered] = useState(false)
  const quoteMatch = content.match(/^QUOTE::([\s\S]*?)::ENDQUOTE\n([\s\S]*)$/)
  const quote    = quoteMatch?.[1] ?? null
  const question = quoteMatch?.[2] ?? content
  const ts = formatTimestamp(timestamp)

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px 20px' }}
    >
      <div style={{ maxWidth: '70%', display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>
        {quote && (
          <div style={{
            background: 'color-mix(in srgb, var(--accent) 6%, transparent)',
            border: '1px solid color-mix(in srgb, var(--accent) 12%, transparent)',
            borderRadius: '12px 12px 4px 12px', padding: '8px 14px',
            fontSize: '0.78rem', color: 'var(--txt3)', fontStyle: 'italic',
            lineHeight: 1.55, display: 'flex', gap: '8px', alignItems: 'flex-start',
          }}>
            <div style={{ width: '2px', borderRadius: '2px', background: 'var(--accent)', alignSelf: 'stretch', flexShrink: 0, opacity: 0.5 }} />
            <span>{quote.length > 150 ? quote.slice(0, 150) + '…' : quote}</span>
          </div>
        )}
        <div style={{
          background: 'var(--accent)', borderRadius: '18px 18px 4px 18px',
          padding: '10px 16px', fontSize: '0.86rem', lineHeight: 1.6,
          color: 'white', fontWeight: 500, letterSpacing: '0.01em',
        }}>
          {question}
        </div>
        {ts && (
          <div style={{ fontSize: '0.62rem', color: 'var(--txt3)', opacity: hovered ? 0.7 : 0, transition: 'opacity 0.2s ease' }}>
            {ts}
          </div>
        )}
      </div>
    </div>
  )
}

function ChatMessageInner({ message, sources, isStreaming, isLast, timestamp, onRegenerate }: Props) {
  if (message.role === 'user') {
    return <UserMessage content={message.content} timestamp={timestamp} />
  }
  return (
    <AIMessage
      content={message.content}
      sources={sources}
      isStreaming={isStreaming}
      isLast={isLast}
      timestamp={timestamp}
      onRegenerate={onRegenerate}
    />
  )
}

export default React.memo(ChatMessageInner)
