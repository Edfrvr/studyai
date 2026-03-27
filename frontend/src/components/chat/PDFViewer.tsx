'use client'
import { useEffect, useRef } from 'react'

interface Props {
  url: string
  onTextSelect?: (text: string, x: number, y: number) => void
  onAskAI?:     (text: string) => void
  onAddNote?:   (text: string) => void
}

export default function PDFViewer({ url, onTextSelect, onAskAI, onAddNote }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === 'pdf-ask-ai'  && onAskAI)   { onAskAI(e.data.text);   return }
      if (e.data?.type === 'pdf-add-note' && onAddNote) { onAddNote(e.data.text); return }
      if (e.data?.type === 'pdf-text-selected' && onTextSelect) {
        const { text, rect } = e.data
        const iframeRect = iframeRef.current?.getBoundingClientRect()
        if (!iframeRect) return
        onTextSelect(text, iframeRect.left + rect.left + rect.width / 2, iframeRect.top + rect.top)
      }
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [onTextSelect, onAskAI, onAddNote])

  return (
    <iframe
      ref={iframeRef}
      src={`/pdf-viewer.html?url=${encodeURIComponent(url)}`}
      style={{ flex: 1, width: '100%', height: '100%', border: 'none' }}
      title="PDF Viewer"
    />
  )
}