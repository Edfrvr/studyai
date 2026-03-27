'use client'
import { useAuth } from '@/context/AuthContext'
import LockOverlay from '@/components/LockOverlay'
import { useState, useEffect } from 'react'
import { ClipboardList, AlertCircle, Loader2, ChevronDown, ChevronUp, Check } from 'lucide-react'
import FileUpload from '../../components/upload/FileUpload'
import { useUpload } from '../../hooks/useUpload'
import { generateQuestions } from '../../lib/api'
import { upsertSession } from '../../lib/sessions'
import type { QuestionType, DifficultyLevel, Question, PracticeResponse } from '../../types'
import 'katex/dist/katex.min.css'
import katex from 'katex'

const QTYPES = [
  { value: 'mcq' as QuestionType,        label: 'Multiple Choice', color: '#3b82f6' },
  { value: 'short' as QuestionType,      label: 'Short Answer',    color: '#8b5cf6' },
  { value: 'theory' as QuestionType,     label: 'Theory',          color: '#f59e0b' },
  { value: 'conceptual' as QuestionType, label: 'Conceptual',      color: '#10b981' },
]

const DIFFS = [
  { value: 'basic' as DifficultyLevel,       label: 'Basic'       },
  { value: 'medium' as DifficultyLevel,      label: 'Medium'      },
  { value: 'exam' as DifficultyLevel,        label: 'Exam Level'  },
  { value: 'challenging' as DifficultyLevel, label: 'Challenging' },
]

const TYPE_COLORS: Record<QuestionType, string> = {
  mcq: '#3b82f6', short: '#8b5cf6', theory: '#f59e0b', conceptual: '#10b981'
}

function MathText({ text }: { text: string }) {
  if (!text) return <span />
  let out = text
  out = out.replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => { try { return '<div style="overflow-x:auto;padding:6px 0">' + katex.renderToString(m.trim(), { displayMode: true, throwOnError: false }) + '</div>' } catch { return _ } })
  out = out.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => { try { return '<div style="overflow-x:auto;padding:6px 0">' + katex.renderToString(m.trim(), { displayMode: true, throwOnError: false }) + '</div>' } catch { return _ } })
  out = out.replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => { try { return katex.renderToString(m.trim(), { displayMode: false, throwOnError: false }) } catch { return _ } })
  out = out.replace(/\$([^\$\n]+?)\$/g, (_, m) => { try { return katex.renderToString(m.trim(), { displayMode: false, throwOnError: false }) } catch { return _ } })
  return <span dangerouslySetInnerHTML={{ __html: out }} />
}

function QuestionCard({ q }: { q: Question }) {
  const [revealed, setRevealed] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const color = TYPE_COLORS[q.type]

  return (
    <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:'1rem', padding:'1.25rem', display:'flex', flexDirection:'column', gap:'0.75rem' }}>
      <div style={{ display:'flex', alignItems:'center', gap:'6px' }}>
        <span style={{ background:`color-mix(in srgb, ${color} 12%, transparent)`, color, border:`1px solid color-mix(in srgb, ${color} 25%, transparent)`, borderRadius:'5px', padding:'2px 8px', fontSize:'0.62rem', fontWeight:700, textTransform:'uppercase' }}>{q.type}</span>
        <span style={{ background:'var(--bg-hover)', color:'var(--txt3)', borderRadius:'5px', padding:'2px 8px', fontSize:'0.62rem', fontWeight:600, textTransform:'uppercase' }}>{q.difficulty}</span>
        <span style={{ marginLeft:'auto', fontSize:'0.7rem', color:'var(--txt3)', fontWeight:600 }}>Q{q.id}</span>
      </div>
      <p style={{ color:'var(--txt)', fontSize:'0.88rem', fontWeight:600, lineHeight:1.6, margin:0 }}><MathText text={q.question} /></p>
      {q.options && (
        <div style={{ display:'flex', flexDirection:'column', gap:'6px' }}>
          {q.options.map(opt => {
            const isCorrect  = revealed && opt.label === q.answer
            const isWrong    = revealed && selected === opt.label && opt.label !== q.answer
            const isSelected = selected === opt.label
            return (
              <button key={opt.label} onClick={() => !revealed && setSelected(opt.label)} style={{ width:'100%', textAlign:'left', display:'flex', gap:'10px', alignItems:'flex-start', padding:'9px 12px', borderRadius:'8px', fontSize:'0.82rem', cursor: revealed ? 'default' : 'pointer', fontFamily:'inherit', transition:'all 0.15s', border: isCorrect ? '1px solid #22c55e' : isWrong ? '1px solid #ef4444' : isSelected ? '1px solid var(--accent)' : '1px solid var(--border)', background: isCorrect ? 'rgba(34,197,94,0.08)' : isWrong ? 'rgba(239,68,68,0.08)' : isSelected ? 'var(--soft)' : 'var(--bg)', color: isCorrect ? '#86efac' : isWrong ? '#fca5a5' : isSelected ? 'var(--txt)' : 'var(--txt2)' }}>
                <span style={{ fontWeight:700, fontSize:'0.75rem', flexShrink:0, marginTop:'1px' }}>{opt.label}</span>
                <MathText text={opt.text} />
              </button>
            )
          })}
        </div>
      )}
      <button onClick={() => setRevealed(!revealed)} style={{ display:'flex', alignItems:'center', gap:'4px', fontSize:'0.75rem', color:'var(--txt3)', background:'none', border:'none', cursor:'pointer', fontFamily:'inherit', padding:0 }}>
        {revealed ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        {revealed ? 'Hide' : 'Show'} Answer
      </button>
      {revealed && (
        <div style={{ background:'var(--bg-hover)', border:'1px solid var(--border)', borderRadius:'8px', padding:'12px 14px', display:'flex', flexDirection:'column', gap:'6px' }}>
          <p style={{ margin:0, fontSize:'0.82rem' }}><span style={{ color:'#22c55e', fontWeight:700 }}>Answer: </span><span style={{ color:'var(--txt)' }}><MathText text={q.answer} /></span></p>
          <p style={{ margin:0, fontSize:'0.8rem', color:'var(--txt2)', lineHeight:1.6 }}><MathText text={q.explanation} /></p>
        </div>
      )}
    </div>
  )
}

export default function PracticePage() {
  const { user, loading: authLoading } = useAuth()
  const upload = useUpload()
  const [topic, setTopic]           = useState('')
  const [types, setTypes]           = useState<QuestionType[]>(['mcq', 'short'])
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('exam')
  const [numQ, setNumQ]             = useState(10)
  const [result, setResult]         = useState<PracticeResponse | null>(null)
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState<string | null>(null)

  // Persist result across navigations
  useEffect(() => {
    try { const s = localStorage.getItem('studyai-practice-last'); if (s) setResult(JSON.parse(s)) } catch {}
  }, [])
  useEffect(() => {
    if (result) try { localStorage.setItem('studyai-practice-last', JSON.stringify(result)) } catch {}
  }, [result])

  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  const toggleType = (t: QuestionType) =>
    setTypes(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])

  const handleGenerate = async () => {
    if (!upload.session && !topic.trim()) return
    if (types.length === 0) return setError('Select at least one question type.')
    setError(null); setLoading(true); setResult(null)
    try {
      const res = await generateQuestions({ session_id: upload.session?.session_id, topic: topic.trim() || undefined, question_types: types, difficulty, num_questions: numQ })
      setResult(res)
      upsertSession({ name: topic.trim() || 'Practice', messageCount: res.questions.length, type: 'practice' })
    } catch (e: any) {
      setError(e?.message || 'Generation failed. Please try again.')
    } finally { setLoading(false) }
  }

  return (
    <div style={{ position: 'relative', height: '100%', width: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ height:'100%', overflowY:'auto', background:'var(--bg)' }}>
        <div style={{ maxWidth:'800px', margin:'0 auto', padding:'2rem' }}>

          <div style={{ display:'flex', alignItems:'center', gap:'0.75rem', marginBottom:'2rem' }}>
            <div style={{ width:'36px', height:'36px', background:'rgba(16,185,129,0.1)', borderRadius:'10px', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <ClipboardList size={17} color="#10b981" />
            </div>
            <div>
              <h1 style={{ margin:0, fontWeight:800, fontSize:'1.1rem', color:'var(--txt)' }}>Practice Question Generator</h1>
              <p style={{ margin:0, fontSize:'0.75rem', color:'var(--txt3)' }}>Simulate realistic exam preparation</p>
            </div>
          </div>

          <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:'1rem', padding:'1.5rem', marginBottom:'1.5rem', display:'flex', flexDirection:'column', gap:'1.25rem' }}>
            <div style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap:'1.25rem' }}>
              <div>
                <p style={{ fontSize:'0.65rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.1em', color:'var(--txt3)', margin:'0 0 0.5rem' }}>Upload Slides</p>
                <FileUpload onFileSelect={upload.handleUpload} selectedFile={upload.file} onClear={upload.reset} isUploading={upload.uploading} />
                {upload.uploading && <p style={{ fontSize:'0.7rem', color:'var(--accent)', marginTop:'6px' }}>Processing…</p>}
                {upload.error    && <p style={{ fontSize:'0.7rem', color:'#f87171', marginTop:'6px' }}>{upload.error}</p>}
              </div>
              <div>
                <p style={{ fontSize:'0.65rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.1em', color:'var(--txt3)', margin:'0 0 0.5rem' }}>Or Enter Topic</p>
                <textarea rows={4} value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g. Organic Chemistry – Reaction Mechanisms"
                  style={{ width:'100%', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'8px 12px', fontSize:'0.83rem', color:'var(--txt)', resize:'none', outline:'none', fontFamily:'inherit' }} />
              </div>
            </div>

            <div>
              <p style={{ fontSize:'0.65rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.1em', color:'var(--txt3)', margin:'0 0 0.6rem' }}>Question Types</p>
              <div style={{ display:'flex', gap:'8px', flexWrap:'wrap' }}>
                {QTYPES.map(t => {
                  const on = types.includes(t.value)
                  return (
                    <button key={t.value} onClick={() => toggleType(t.value)} style={{ display:'flex', alignItems:'center', gap:'5px', padding:'6px 14px', borderRadius:'8px', fontSize:'0.8rem', fontWeight:600, cursor:'pointer', fontFamily:'inherit', transition:'all 0.15s', border: on ? `1px solid ${t.color}` : '1px solid var(--border)', background: on ? `color-mix(in srgb, ${t.color} 12%, transparent)` : 'transparent', color: on ? t.color : 'var(--txt2)' }}>
                      {on && <Check size={11} />}{t.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div style={{ display:'flex', gap:'2rem', flexWrap:'wrap', alignItems:'flex-start' }}>
              <div>
                <p style={{ fontSize:'0.65rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.1em', color:'var(--txt3)', margin:'0 0 0.6rem' }}>Difficulty</p>
                <div style={{ display:'flex', gap:'6px', flexWrap:'wrap' }}>
                  {DIFFS.map(d => (
                    <button key={d.value} onClick={() => setDifficulty(d.value)} style={{ padding:'6px 14px', borderRadius:'8px', fontSize:'0.78rem', fontWeight:600, cursor:'pointer', fontFamily:'inherit', transition:'all 0.15s', border: difficulty === d.value ? '1px solid #f59e0b' : '1px solid var(--border)', background: difficulty === d.value ? 'rgba(245,158,11,0.1)' : 'transparent', color: difficulty === d.value ? '#f59e0b' : 'var(--txt2)' }}>
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p style={{ fontSize:'0.65rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.1em', color:'var(--txt3)', margin:'0 0 0.6rem' }}>Number of Questions</p>
                <input type="number" min={1} max={30} value={numQ} onChange={e => setNumQ(Number(e.target.value))}
                  style={{ width:'80px', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'6px 12px', fontSize:'0.83rem', color:'var(--txt)', outline:'none', fontFamily:'inherit' }} />
              </div>
            </div>

            <button onClick={handleGenerate} disabled={loading || (!upload.session && !topic.trim()) || types.length === 0}
              style={{ width:'100%', padding:'0.7rem', background:'var(--accent)', color:'#fff', border:'none', borderRadius:'9px', fontWeight:700, fontSize:'0.88rem', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:'6px', fontFamily:'inherit', opacity:(loading || (!upload.session && !topic.trim()) || types.length === 0) ? 0.5 : 1 }}>
              {loading ? <><Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Generating…</> : <><ClipboardList size={14} /> Generate Questions</>}
            </button>
            {error && <p style={{ fontSize:'0.72rem', color:'#f87171', display:'flex', alignItems:'center', gap:'4px', margin:0 }}><AlertCircle size={12} /> {error}</p>}
          </div>

          {result && (
            <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
              <p style={{ fontSize:'0.8rem', color:'var(--txt3)', margin:0 }}>{result.total} questions generated</p>
              {result.questions.map(q => <QuestionCard key={q.id} q={q} />)}
            </div>
          )}
        </div>
      </div>

      {!authLoading && !user && <LockOverlay feature="Practice" />}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
