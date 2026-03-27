'use client'
import { useAuth } from '@/context/AuthContext'
import LockOverlay from '@/components/LockOverlay'
import { useState, useEffect } from 'react'
import { Zap, AlertCircle, Loader2, BookMarked } from 'lucide-react'
import FileUpload from '../../components/upload/FileUpload'
import { useUpload } from '../../hooks/useUpload'
import { getLamlaSummary } from '../../lib/api'
import { upsertSession } from '@/lib/sessions'
import type { LamlaLevel, LamlaResponse } from '../../types'
import 'katex/dist/katex.min.css'
import katex from 'katex'

const LEVELS = [
  { value: 'normal' as LamlaLevel, label: 'Normal', desc: 'Full explanation', color: '#3b82f6' },
  { value: 'exam' as LamlaLevel, label: 'Exam', desc: 'Key concepts & formulas', color: '#f59e0b' },
  { value: 'cram' as LamlaLevel, label: 'Ultra Cram', desc: 'Last 30 minutes', color: '#ef4444' },
  { value: 'eli5' as LamlaLevel, label: 'ELI5', desc: 'Explain like I am 5', color: '#8b5cf6' },
]

function renderMath(text: string): string {
  if (!text) return ''
  text = text.replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => {
    try { return '<div style="overflow-x:auto;padding:6px 0">' + katex.renderToString(m.trim(), { displayMode: true, throwOnError: false }) + '</div>' }
    catch { return _ }
  })
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => {
    try { return '<div style="overflow-x:auto;padding:6px 0">' + katex.renderToString(m.trim(), { displayMode: true, throwOnError: false }) + '</div>' }
    catch { return _ }
  })
  text = text.replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => {
    try { return katex.renderToString(m.trim(), { displayMode: false, throwOnError: false }) }
    catch { return _ }
  })
  text = text.replace(/\$([^\$\n]+?)\$/g, (_, m) => {
    try { return katex.renderToString(m.trim(), { displayMode: false, throwOnError: false }) }
    catch { return _ }
  })
  return text
}

function MathText({ text }: { text: string }) {
  return <span dangerouslySetInnerHTML={{ __html: renderMath(text) }} />
}

export default function LamlaPage() {
  const { user, loading: authLoading } = useAuth()
  const upload = useUpload()
  const [topic, setTopic]     = useState('')
  const [level, setLevel]     = useState<LamlaLevel>('exam')
  const [result, setResult]   = useState<LamlaResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)

  const generate = async () => {
    if (!upload.session && !topic.trim()) return
    setError(null); setLoading(true); setResult(null)
    try {
      const res = await getLamlaSummary({ session_id: upload.session?.session_id, topic: topic.trim() || undefined, level })
      setResult(res)
      upsertSession({
  name: topic.trim() || upload.file?.name || 'LAMLA Session',
  messageCount: 1,
  type: 'lamla',
})
    } catch (e: any) {
      setError(e?.message || 'Generation failed.')
    } finally { setLoading(false) }
  }

  const activeLevel = LEVELS.find(l => l.value === level)!
  // Persist result across navigations
  useEffect(() => {
    try { const s = localStorage.getItem('studyai-lamla-last'); if (s) setResult(JSON.parse(s)) } catch {}
  }, [])
  useEffect(() => {
    if (result) try { localStorage.setItem('studyai-lamla-last', JSON.stringify(result)) } catch {}
  }, [result])

  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  return (
    <div style={{ position: 'relative', height: '100%', width: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ height: '100%', overflowY: 'auto', background: 'var(--bg)' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem' }}>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
            <div style={{ width: '36px', height: '36px', background: 'rgba(245,158,11,0.1)', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={17} color="#f59e0b" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontWeight: 800, fontSize: '1.1rem', color: 'var(--txt)' }}>LAMLA — Last Minute Learning AI</h1>
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--txt3)' }}>Tiered summaries built for exam prep</p>
            </div>
          </div>

          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '1rem', padding: '1.5rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '1.25rem', marginBottom: '1.25rem' }}>
              <div>
                <p style={{ fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--txt3)', marginBottom: '0.5rem' }}>Option A — Upload Slides</p>
                <FileUpload onFileSelect={upload.handleUpload} selectedFile={upload.file} onClear={upload.reset} isUploading={upload.uploading} />
                {upload.uploading && <p style={{ fontSize: '0.7rem', color: 'var(--accent)', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}><Loader2 size={10} style={{ animation: 'spin 1s linear infinite' }} /> Processing…</p>}
                {upload.error && <p style={{ fontSize: '0.7rem', color: '#f87171', marginTop: '6px' }}>{upload.error}</p>}
              </div>
              <div>
                <p style={{ fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--txt3)', marginBottom: '0.5rem' }}>Option B — Enter Topic</p>
                <textarea rows={4} value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g. Vectors and Geometry"
                  style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '8px', padding: '8px 12px', fontSize: '0.83rem', color: 'var(--txt)', resize: 'none', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }} />
              </div>
            </div>

            <p style={{ fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--txt3)', marginBottom: '0.6rem' }}>Summary Level</p>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : '1fr 1fr 1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
              {LEVELS.map(l => (
                <button key={l.value} onClick={() => setLevel(l.value)} style={{ padding: '0.75rem', borderRadius: '10px', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', transition: 'all 0.15s', border: level === l.value ? `2px solid ${l.color}` : '1px solid var(--border)', background: level === l.value ? `color-mix(in srgb, ${l.color} 12%, transparent)` : 'var(--bg)', color: level === l.value ? l.color : 'var(--txt2)' }}>
                  <p style={{ margin: '0 0 2px', fontWeight: 700, fontSize: '0.85rem' }}>{l.label}</p>
                  <p style={{ margin: 0, fontSize: '0.7rem', opacity: 0.7 }}>{l.desc}</p>
                </button>
              ))}
            </div>

            <button onClick={generate} disabled={loading || (!upload.session && !topic.trim())}
              style={{ width: '100%', padding: '0.7rem', background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '9px', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontFamily: 'inherit', opacity: (loading || (!upload.session && !topic.trim())) ? 0.5 : 1 }}>
              {loading ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Generating…</> : <><Zap size={14} /> Generate {activeLevel.label} Summary</>}
            </button>
            {error && <p style={{ fontSize: '0.72rem', color: '#f87171', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}><AlertCircle size={12} /> {error}</p>}
          </div>

          {result && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '1rem', padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.75rem' }}>
                  <BookMarked size={14} color="#f59e0b" />
                  <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--txt)' }}>Summary</span>
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--txt2)', lineHeight: 1.7 }}>
                  <MathText text={result.summary} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {!authLoading && !user && <LockOverlay feature="LAMLA" />}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
