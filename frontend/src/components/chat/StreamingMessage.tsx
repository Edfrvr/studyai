'use client'
import React from 'react'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'

function preprocessMath(text: string): string {
  return text
    .replace(/\\\[([\\s\\S]*?)\\\]/g, '\n$$\n$1\n$$\n')
    .replace(/\\\(([\\s\\S]*?)\\\)/g, '$$$1$$')
}

interface Props {
  content: string
  isStreaming: boolean
}

function StreamingMessageInner({ content, isStreaming }: Props) {
  if (isStreaming) {
    return (
      <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
        {content}
        <span style={{
          display: 'inline-block', width: '2px', height: '1em',
          background: 'var(--accent)', marginLeft: '2px',
          verticalAlign: 'text-bottom',
          animation: 'sm-blink 1s step-end infinite',
          borderRadius: '1px',
        }} />
      </span>
    )
  }

  const text = preprocessMath(content)

  return (
    <>
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          p: ({ children }) => (
            <p style={{ margin: '0 0 0.6rem', color: 'var(--txt2)', lineHeight: 1.7 }}>
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul style={{ paddingLeft: '1.2rem', margin: '0.3rem 0 0.6rem', listStyleType: 'none' }}>
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol style={{ paddingLeft: '1.2rem', margin: '0.3rem 0 0.6rem' }}>
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li style={{ marginBottom: '0.3rem', color: 'var(--txt2)', paddingLeft: '0.4rem', position: 'relative' }}>
              <span style={{ position: 'absolute', left: '-0.6rem', color: 'var(--accent)', opacity: 0.5, fontSize: '0.7em', top: '0.35em' }}>•</span>
              {children}
            </li>
          ),
          strong: ({ children }) => (
            <strong style={{ color: 'var(--txt)', fontWeight: 600 }}>{children}</strong>
          ),
          h1: ({ children }) => (
            <h1 style={{ color: 'var(--txt)', fontWeight: 700, fontSize: '1.05rem', margin: '1.2rem 0 0.5rem', letterSpacing: '-0.01em' }}>
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 style={{ color: 'var(--txt)', fontWeight: 600, fontSize: '0.95rem', margin: '1rem 0 0.4rem', letterSpacing: '-0.01em' }}>
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 style={{ color: 'var(--txt)', fontWeight: 600, fontSize: '0.9rem', margin: '0.8rem 0 0.3rem' }}>
              {children}
            </h3>
          ),
          code: ({ className, children }) => {
            const isBlock = className?.includes('language-')
            if (isBlock) return (
              <pre style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '10px', padding: '14px 18px', overflowX: 'auto', margin: '0.6rem 0 0.8rem', fontSize: '0.8rem', lineHeight: 1.65 }}>
                <code style={{ color: '#34d399', fontFamily: "'SF Mono','Fira Code','JetBrains Mono',monospace", fontSize: '0.8rem' }}>
                  {children}
                </code>
              </pre>
            )
            return (
              <code style={{ background: 'color-mix(in srgb, var(--accent) 8%, transparent)', color: 'var(--accent)', padding: '1.5px 5px', borderRadius: '4px', fontSize: '0.82em', fontFamily: "'SF Mono','Fira Code',monospace" }}>
                {children}
              </code>
            )
          },
          blockquote: ({ children }) => (
            <blockquote style={{ borderLeft: '2px solid color-mix(in srgb, var(--accent) 40%, transparent)', paddingLeft: '14px', margin: '0.6rem 0', color: 'var(--txt3)', fontStyle: 'italic', fontSize: '0.85rem' }}>
              {children}
            </blockquote>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
      <style>{`@keyframes sm-blink { 0%,100% { opacity:1 } 50% { opacity:0 } }`}</style>
    </>
  )
}

export default React.memo(StreamingMessageInner)
