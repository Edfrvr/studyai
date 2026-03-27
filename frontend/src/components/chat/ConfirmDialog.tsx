'use client'
import { useEffect, useRef } from 'react'

interface Props {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  confirmColor?: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDialog({
  open, title, message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmColor = '#f87171',
  onConfirm, onCancel,
}: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onCancel])

  useEffect(() => { if (open && ref.current) ref.current.focus() }, [open])

  if (!open) return null

  return (
    <>
      <div
        onClick={onCancel}
        style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.5)',
          backdropFilter: 'blur(4px)',
          zIndex: 1000,
          animation: 'cfd-fade 0.15s ease',
        }}
      />
      <div
        ref={ref}
        tabIndex={-1}
        style={{
          position: 'fixed', top: '50%', left: '50%',
          transform: 'translate(-50%,-50%)',
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: '14px',
          padding: '24px',
          width: '360px', maxWidth: '90vw',
          zIndex: 1001,
          boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
          fontFamily: "'Outfit',sans-serif",
          animation: 'cfd-scale 0.15s ease',
          outline: 'none',
        }}
      >
        <h3 style={{ color: 'var(--txt)', fontSize: '1rem', fontWeight: 700, margin: '0 0 8px' }}>
          {title}
        </h3>
        <p style={{ color: 'var(--txt3)', fontSize: '0.85rem', lineHeight: 1.6, margin: '0 0 24px' }}>
          {message}
        </p>
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <button
            onClick={onCancel}
            style={{
              padding: '8px 18px', borderRadius: '8px',
              border: '1px solid var(--border)',
              background: 'transparent', color: 'var(--txt2)',
              fontSize: '0.82rem', fontWeight: 600,
              cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            style={{
              padding: '8px 18px', borderRadius: '8px',
              border: 'none',
              background: confirmColor, color: 'white',
              fontSize: '0.82rem', fontWeight: 600,
              cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
      <style>{`
        @keyframes cfd-fade  { from { opacity:0 } to { opacity:1 } }
        @keyframes cfd-scale { from { opacity:0; transform:translate(-50%,-50%) scale(0.95) } to { opacity:1; transform:translate(-50%,-50%) scale(1) } }
      `}</style>
    </>
  )
}
