'use client';
import React from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { BookOpen, Zap, ClipboardList, Home, GraduationCap, Settings, HelpCircle, LogOut, Moon, Sun, Sparkles, MessageSquare, ChevronLeft, ChevronRight, ChevronUp, Plus, Trash2, ChevronDown, Undo2 } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useTheme } from '../ThemeProvider'
import { loadMemory, saveMemory, defaultMemory, type Memory } from '../../lib/memory'
import { useAuth } from '@/context/AuthContext'
import ConfirmDialog from '@/components/chat/ConfirmDialog'

const nav = [
  { href: '/',         icon: Home,          label: 'Home'       },
  { href: '/chat',     icon: BookOpen,       label: 'Slide Chat' },
  { href: '/lamla',    icon: Zap,            label: 'LAMLA'      },
  { href: '/practice', icon: ClipboardList,  label: 'Practice'   },
]

const mainThemes = [
  { id: 'theme-dark'  as const, icon: Moon,     label: 'Dark'  },
  { id: 'theme-pink'  as const, icon: Sparkles, label: 'Pink'  },
  { id: 'theme-light' as const, icon: Sun,       label: 'Light' },
]

const extraThemes = [
  // ── Batch 1 ──
  { id: 'theme-parchment' as const, label: 'Parchment',  accent: '#d97706', accent2: '#fbbf24' },
  { id: 'theme-neon'      as const, label: 'Neon Noir',  accent: '#00ff88', accent2: '#00e5ff' },
  { id: 'theme-frosted'   as const, label: 'Frosted',    accent: '#6366f1', accent2: '#ec4899' },
  { id: 'theme-brutalist' as const, label: 'Brutalist',  accent: '#1a1a1a', accent2: '#444'    },
  { id: 'theme-coral'     as const, label: 'Coral',      accent: '#ff6b6b', accent2: '#ffd93d' },
  { id: 'theme-ocean'     as const, label: 'Ocean',      accent: '#06b6d4', accent2: '#0ea5e9' },
  // ── Batch 2 (Sci-fi) ──
  { id: 'theme-hud'       as const, label: 'HUD',        accent: '#00b4ff', accent2: '#00e5ff' },
  { id: 'theme-cyberpunk' as const, label: 'Cyberpunk',  accent: '#ff00c8', accent2: '#ffdc00' },
  { id: 'theme-holo'      as const, label: 'Holo',       accent: '#c080ff', accent2: '#ff80c8' },
  { id: 'theme-tokyo'     as const, label: 'Tokyo',      accent: '#ff6b9d', accent2: '#c44dff' },
  { id: 'theme-obsidian'  as const, label: 'Obsidian',   accent: '#b48c3c', accent2: '#e8c97a' },
  { id: 'theme-synthwave' as const, label: 'Synthwave',  accent: '#ff0080', accent2: '#00c8ff' },
  { id: 'theme-sage'      as const, label: 'Sage',       accent: '#4a7c59', accent2: '#86bc78' },
  { id: 'theme-crimson'   as const, label: 'Crimson',    accent: '#dc143c', accent2: '#8b0000' },
]

function MemoryModal({ onClose }: { onClose: () => void }) {
  const [mem, setMem] = useState<Memory>(loadMemory)
  const [subjectInput, setSubjectInput] = useState('')
  const [saved, setSaved] = useState(false)

  const addSubject = () => {
    const s = subjectInput.trim()
    if (!s || mem.subjects.includes(s)) return
    setMem(prev => ({ ...prev, subjects: [...prev.subjects, s] }))
    setSubjectInput('')
  }

  const removeSubject = (s: string) =>
    setMem(prev => ({ ...prev, subjects: prev.subjects.filter(x => x !== s) }))

  const handleSave = () => {
    saveMemory(mem)
    setSaved(true)
    setTimeout(() => { setSaved(false); onClose() }, 800)
  }

  const field = (label: string, key: keyof Memory, placeholder: string) => (
    <div style={{ marginBottom: '1rem' }}>
      <label style={{ fontSize:'0.65rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.1em', color:'var(--txt3)', display:'block', marginBottom:'0.4rem' }}>{label}</label>
      <input value={mem[key] as string} onChange={e => setMem(prev => ({ ...prev, [key]: e.target.value }))}
        placeholder={placeholder}
        style={{ width:'100%', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'8px 12px', fontSize:'0.83rem', color:'var(--txt)', outline:'none', fontFamily:'inherit', boxSizing:'border-box' }} />
    </div>
  )

  return (
    <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:'420px', maxWidth:'90vw', background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:'16px', padding:'1.5rem', zIndex:101, boxShadow:'0 24px 64px rgba(0,0,0,0.6)' }}>
      <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'1.5rem' }}>
        <div style={{ width:'32px', height:'32px', background:'var(--soft)', borderRadius:'8px', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <Settings size={15} color='var(--accent)' />
        </div>
        <div>
          <p style={{ margin:0, fontWeight:700, fontSize:'0.9rem', color:'var(--txt)' }}>Your Memory</p>
          <p style={{ margin:0, fontSize:'0.7rem', color:'var(--txt3)' }}>AI remembers this across all sessions</p>
        </div>
        <button onClick={onClose} style={{ marginLeft:'auto', background:'none', border:'none', cursor:'pointer', color:'var(--txt3)', fontSize:'1.2rem', fontFamily:'inherit' }}>✕</button>
      </div>

      {field('Your Name', 'name', 'e.g. Kwame')}
      {field('Study Level', 'level', 'e.g. University Year 2, A-Level, High School')}

      <div style={{ marginBottom:'1rem' }}>
        <label style={{ fontSize:'0.65rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.1em', color:'var(--txt3)', display:'block', marginBottom:'0.4rem' }}>Subjects</label>
        <div style={{ display:'flex', flexWrap:'wrap', gap:'6px', marginBottom:'6px' }}>
          {mem.subjects.map(s => (
            <span key={s} style={{ display:'flex', alignItems:'center', gap:'4px', background:'var(--soft)', color:'var(--accent)', border:'1px solid color-mix(in srgb, var(--accent) 25%, transparent)', borderRadius:'999px', padding:'3px 10px', fontSize:'0.75rem', fontWeight:600 }}>
              {s}
              <button onClick={() => removeSubject(s)} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--accent)', padding:0, display:'flex', alignItems:'center' }}><Trash2 size={10} /></button>
            </span>
          ))}
        </div>
        <div style={{ display:'flex', gap:'6px' }}>
          <input value={subjectInput} onChange={e => setSubjectInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addSubject()}
            placeholder="e.g. Physics, Maths…"
            style={{ flex:1, background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'7px 12px', fontSize:'0.8rem', color:'var(--txt)', outline:'none', fontFamily:'inherit' }} />
          <button onClick={addSubject} style={{ background:'var(--soft)', border:'1px solid color-mix(in srgb, var(--accent) 25%, transparent)', borderRadius:'8px', padding:'7px 12px', cursor:'pointer', color:'var(--accent)', display:'flex', alignItems:'center', gap:'4px', fontSize:'0.78rem', fontWeight:600, fontFamily:'inherit' }}>
            <Plus size={12} /> Add
          </button>
        </div>
      </div>

      {field('Preferences', 'preferences', 'e.g. Explain simply, use examples, avoid jargon')}

      <div style={{ marginBottom:'1.25rem' }}>
        <label style={{ fontSize:'0.65rem', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.1em', color:'var(--txt3)', display:'block', marginBottom:'0.4rem' }}>Extra Notes</label>
        <textarea value={mem.notes} onChange={e => setMem(prev => ({ ...prev, notes: e.target.value }))}
          placeholder="Anything else the AI should know about you…" rows={2}
          style={{ width:'100%', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'8px 12px', fontSize:'0.83rem', color:'var(--txt)', outline:'none', fontFamily:'inherit', resize:'none', boxSizing:'border-box' }} />
      </div>

      <button onClick={handleSave} style={{ width:'100%', padding:'0.7rem', background: saved ? '#22c55e' : 'var(--accent)', color:'white', border:'none', borderRadius:'9px', fontWeight:700, fontSize:'0.88rem', cursor:'pointer', fontFamily:'inherit', transition:'background 0.2s' }}>
        {saved ? '✓ Saved!' : 'Save Memory'}
      </button>
    </div>
  )
}

function QuickGuideModal({ onClose }: { onClose: () => void }) {
  const features = [
    { label: 'Slide Chat', desc: 'Upload PDF/PPTX slides and chat with AI about them' },
    { label: 'LAMLA', desc: 'Generate tiered study summaries — Normal, Exam, Cram, or ELI5' },
    { label: 'Practice', desc: 'Generate exam-style practice questions from your slides or any topic' },
    { label: 'Themes', desc: 'Click your profile area, then change themes from the popup menu' },
    { label: 'Memory', desc: 'Set your name, subjects, and preferences for personalised AI responses' },
  ]
  return (
    <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:'420px', maxWidth:'90vw', background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:'16px', padding:'1.5rem', zIndex:101, boxShadow:'0 24px 64px rgba(0,0,0,0.6)' }}>
      <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'1.5rem' }}>
        <div style={{ width:'32px', height:'32px', background:'var(--soft)', borderRadius:'8px', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <HelpCircle size={15} color='var(--accent)' />
        </div>
        <div>
          <p style={{ margin:0, fontWeight:700, fontSize:'0.9rem', color:'var(--txt)' }}>Quick Guide</p>
          <p style={{ margin:0, fontSize:'0.7rem', color:'var(--txt3)' }}>How to use StudyAI</p>
        </div>
        <button onClick={onClose} style={{ marginLeft:'auto', background:'none', border:'none', cursor:'pointer', color:'var(--txt3)', fontSize:'1.2rem', fontFamily:'inherit' }}>✕</button>
      </div>
      <div style={{ display:'flex', flexDirection:'column', gap:'0.85rem', marginBottom:'1.25rem' }}>
        {features.map(f => (
          <div key={f.label} style={{ display:'flex', gap:'10px', alignItems:'flex-start' }}>
            <div style={{ width:'6px', height:'6px', borderRadius:'50%', background:'var(--accent)', flexShrink:0, marginTop:'5px' }} />
            <div>
              <p style={{ margin:'0 0 2px', fontWeight:700, fontSize:'0.82rem', color:'var(--txt)' }}>{f.label}</p>
              <p style={{ margin:0, fontSize:'0.75rem', color:'var(--txt3)', lineHeight:1.5 }}>{f.desc}</p>
            </div>
          </div>
        ))}
      </div>
      <button onClick={onClose} style={{ width:'100%', padding:'0.7rem', background:'var(--accent)', color:'white', border:'none', borderRadius:'9px', fontWeight:700, fontSize:'0.88rem', cursor:'pointer', fontFamily:'inherit' }}>
        Got it
      </button>
    </div>
  )
}

function FeedbackModal({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('')
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')
  const handleSend = async () => {
    if (!text.trim()) return
    setErr('')
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/auth/feedback`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text.trim(), email: email.trim() || 'anonymous' }),
      })
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b.detail || 'Failed to send') }
      setSent(true)
      setTimeout(() => { setSent(false); onClose() }, 2000)
    } catch (e: any) { setErr(e.message || 'Something went wrong') }
  }
  return (
    <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:'420px', maxWidth:'90vw', background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:'16px', padding:'1.5rem', zIndex:101, boxShadow:'0 24px 64px rgba(0,0,0,0.6)' }}>
      <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'1.5rem' }}>
        <div style={{ width:'32px', height:'32px', background:'var(--soft)', borderRadius:'8px', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <MessageSquare size={15} color='var(--accent)' />
        </div>
        <div>
          <p style={{ margin:0, fontWeight:700, fontSize:'0.9rem', color:'var(--txt)' }}>Give Feedback</p>
          <p style={{ margin:0, fontSize:'0.7rem', color:'var(--txt3)' }}>Help us improve StudyAI</p>
        </div>
        <button onClick={onClose} style={{ marginLeft:'auto', background:'none', border:'none', cursor:'pointer', color:'var(--txt3)', fontSize:'1.2rem', fontFamily:'inherit' }}>✕</button>
      </div>
      {sent ? (
        <div style={{ textAlign:'center', padding:'1.5rem 0' }}>
          <div style={{ fontSize:'2rem', marginBottom:'0.5rem' }}>🙏</div>
          <p style={{ margin:0, fontWeight:700, color:'var(--txt)', fontSize:'0.9rem' }}>Thanks for your feedback!</p>
        </div>
      ) : (
        <>
          <input value={email} onChange={e => setEmail(e.target.value)} type="email"
            placeholder="Email (optional)"
            style={{ width:'100%', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'8px 12px', fontSize:'0.83rem', color:'var(--txt)', outline:'none', fontFamily:'inherit', boxSizing:'border-box', marginBottom:'8px' }} />
          <textarea value={text} onChange={e => setText(e.target.value)} rows={4}
            placeholder="Report a bug, request a feature, or just say hi…"
            style={{ width:'100%', background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'8px', padding:'10px 12px', fontSize:'0.83rem', color:'var(--txt)', resize:'none', outline:'none', fontFamily:'inherit', boxSizing:'border-box', marginBottom:'1rem' }} />
          {err && <p style={{ color:'#f87171', fontSize:'0.75rem', margin:'-0.5rem 0 0.75rem' }}>{err}</p>}
          <button onClick={handleSend} disabled={!text.trim()} style={{ width:'100%', padding:'0.7rem', background:'var(--accent)', color:'white', border:'none', borderRadius:'9px', fontWeight:700, fontSize:'0.88rem', cursor: text.trim() ? 'pointer' : 'not-allowed', fontFamily:'inherit', opacity: text.trim() ? 1 : 0.5 }}>
            Send Feedback
          </button>
        </>
      )}
    </div>
  )
}

function ClearHistoryModal({ onClose, onConfirm }: { onClose: () => void; onConfirm: () => void }) {
  return (
    <div style={{ position:'fixed', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:'380px', maxWidth:'90vw', background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:'16px', padding:'1.5rem', zIndex:101, boxShadow:'0 24px 64px rgba(0,0,0,0.6)' }}>
      <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'1.25rem' }}>
        <div style={{ width:'32px', height:'32px', background:'rgba(239,68,68,0.12)', borderRadius:'8px', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <Trash2 size={15} color='#ef4444' />
        </div>
        <div>
          <p style={{ margin:0, fontWeight:700, fontSize:'0.9rem', color:'var(--txt)' }}>Clear chat history?</p>
          <p style={{ margin:0, fontSize:'0.7rem', color:'var(--txt3)' }}>This action can be undone within 24 hours</p>
        </div>
        <button onClick={onClose} style={{ marginLeft:'auto', background:'none', border:'none', cursor:'pointer', color:'var(--txt3)', fontSize:'1.2rem', fontFamily:'inherit' }}>✕</button>
      </div>
      <p style={{ fontSize:'0.82rem', color:'var(--txt2)', marginBottom:'1.25rem', lineHeight:1.6, margin:'0 0 1.25rem' }}>
        This will delete all your chat messages. You have 24 hours to undo this action from the settings menu.
      </p>
      <div style={{ display:'flex', gap:'8px' }}>
        <button onClick={onClose} style={{ flex:1, padding:'0.65rem', background:'var(--bg-hover)', color:'var(--txt2)', border:'1px solid var(--border)', borderRadius:'9px', fontWeight:600, fontSize:'0.85rem', cursor:'pointer', fontFamily:'inherit' }}>
          Cancel
        </button>
        <button onClick={onConfirm} style={{ flex:1, padding:'0.65rem', background:'#ef4444', color:'white', border:'none', borderRadius:'9px', fontWeight:700, fontSize:'0.85rem', cursor:'pointer', fontFamily:'inherit' }}>
          Clear History
        </button>
      </div>
    </div>
  )
}

export default function Sidebar() {
  const pathname   = usePathname()
  const router     = useRouter()
  const { theme, setTheme } = useTheme()
  const { user, signOut } = useAuth()
  const [popupOpen,     setPopupOpen]     = useState(false)
  const [collapsed,     setCollapsed]     = useState(false)
  const [memOpen,       setMemOpen]       = useState(false)
  const [memName,       setMemName]       = useState('')
  const [themeExpanded, setThemeExpanded] = useState(false)
  const [guideOpen,     setGuideOpen]     = useState(false)
  const [feedbackOpen,  setFeedbackOpen]  = useState(false)
  const [clearOpen,         setClearOpen]         = useState(false)
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false)
  const [hasUndo,            setHasUndo]            = useState(false)
  const [toast,         setToast]         = useState('')
  const displayName = user?.name || memName || 'Student'

  // Backup cleanup + undo detection on mount
  useEffect(() => {
    const backupTime = localStorage.getItem('studyai-chat-backup-time')
    if (backupTime) {
      if (Date.now() - parseInt(backupTime) > 24 * 60 * 60 * 1000) {
        localStorage.removeItem('studyai-chat-backup')
        localStorage.removeItem('studyai-chat-backup-time')
      } else {
        setHasUndo(true)
      }
    }
  }, [])

  const handleClearConfirm = () => {
    localStorage.setItem('studyai-chat-backup', localStorage.getItem('studyai-chat-history') || '[]')
    localStorage.setItem('studyai-chat-backup-time', Date.now().toString())
    localStorage.removeItem('studyai-chat-history')
    setClearOpen(false)
    setToast('Chat history cleared. You can undo this within 24 hours from Settings.')
    setTimeout(() => window.location.reload(), 1500)
  }

  const handleUndo = () => {
    const backup = localStorage.getItem('studyai-chat-backup')
    if (backup) {
      localStorage.setItem('studyai-chat-history', backup)
      localStorage.removeItem('studyai-chat-backup')
      localStorage.removeItem('studyai-chat-backup-time')
    }
    setPopupOpen(false)
    window.location.reload()
  }

  useEffect(() => {
    const mem = loadMemory()
    if (mem.name) setMemName(mem.name)
  }, [memOpen])

  // Auto-collapse on small screens
  useEffect(() => {
    const check = () => { if (window.innerWidth < 768) setCollapsed(true) }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  return (
    <>
      {toast && (
        <div style={{ position:'fixed', bottom:'1.5rem', left:'50%', transform:'translateX(-50%)', background:'var(--bg-card)', color:'var(--txt)', border:'1px solid var(--border)', padding:'0.75rem 1.25rem', borderRadius:'10px', fontSize:'0.82rem', zIndex:200, whiteSpace:'nowrap', boxShadow:'0 8px 32px rgba(0,0,0,0.4)' }}>
          {toast}
        </div>
      )}
      {popupOpen && <div style={{ position:'fixed', inset:0, zIndex:40 }} onClick={() => setPopupOpen(false)} />}
      {memOpen && (
        <>
          <div onClick={() => setMemOpen(false)} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:100, backdropFilter:'blur(4px)' }} />
          <MemoryModal onClose={() => setMemOpen(false)} />
        </>
      )}
      {guideOpen && (
        <>
          <div onClick={() => setGuideOpen(false)} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:100, backdropFilter:'blur(4px)' }} />
          <QuickGuideModal onClose={() => setGuideOpen(false)} />
        </>
      )}
      {feedbackOpen && (
        <>
          <div onClick={() => setFeedbackOpen(false)} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:100, backdropFilter:'blur(4px)' }} />
          <FeedbackModal onClose={() => setFeedbackOpen(false)} />
        </>
      )}
      {clearOpen && (
        <>
          <div onClick={() => setClearOpen(false)} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:100, backdropFilter:'blur(4px)' }} />
          <ClearHistoryModal onClose={() => setClearOpen(false)} onConfirm={handleClearConfirm} />
        </>
      )}

      <aside style={{ width: collapsed ? '56px' : '210px', height:'100%', background:'var(--bg-sidebar)', borderRight:'1px solid var(--border)', display:'flex', flexDirection:'column', flexShrink:0, transition:'width 0.25s ease', overflow:'hidden' }}>

        {/* Logo */}
        <div style={{ padding:'1rem 0.75rem', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent: collapsed ? 'center' : 'space-between', minHeight:'60px', gap:'0.5rem' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'0.6rem' }}>
            <div style={{ width:'30px', height:'30px', flexShrink:0, background:'linear-gradient(135deg, var(--accent), var(--accent2))', borderRadius:'8px', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <GraduationCap size={14} color="white" />
            </div>
            {!collapsed && <span style={{ color:'var(--txt)', fontWeight:800, fontSize:'0.92rem', whiteSpace:'nowrap', letterSpacing:'-0.02em' }}>Study<span style={{ color:'var(--accent)' }}>AI</span></span>}
          </div>
          {!collapsed && (
            <button onClick={() => setCollapsed(true)} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--txt3)', padding:'4px', borderRadius:'6px', display:'flex', alignItems:'center', flexShrink:0 }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--txt2)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--txt3)')}>
              <ChevronLeft size={15} />
            </button>
          )}
          {collapsed && (
            <button onClick={() => setCollapsed(false)} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--txt3)', padding:'4px', borderRadius:'6px', display:'flex', alignItems:'center', marginTop:'6px' }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--txt2)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--txt3)')}>
              <ChevronRight size={15} />
            </button>
          )}
        </div>

        {/* Nav */}
        <nav style={{ flex:1, padding:'0.6rem', display:'flex', flexDirection:'column', gap:'3px' }}>
          {nav.map(({ href, icon: Icon, label }) => {
            const active = pathname === href || (href !== '/' && pathname.startsWith(href))
            return (
              <Link key={href} href={href} title={collapsed ? label : undefined} style={{ textDecoration:'none' }}>
                <div style={{ display:'flex', alignItems:'center', justifyContent: collapsed ? 'center' : 'flex-start', gap: collapsed ? 0 : '10px', padding: collapsed ? '9px' : '9px 10px', borderRadius:'8px', fontSize:'0.83rem', fontWeight:500, color: active ? 'var(--accent)' : 'var(--txt2)', background: active ? 'var(--soft)' : 'transparent', border:`1px solid ${active ? 'color-mix(in srgb, var(--accent) 30%, transparent)' : 'transparent'}`, transition:'all 0.15s', whiteSpace:'nowrap', overflow:'hidden' }}>
                  <Icon size={15} style={{ flexShrink:0 }} />
                  {!collapsed && label}
                </div>
              </Link>
            )
          })}
        </nav>

        {/* Profile area */}
        <div style={{ padding:'0.6rem', borderTop:'1px solid var(--border)', position:'relative' }}>

          {/* Popup */}
          {popupOpen && !collapsed && (
            <div style={{ position:'absolute', bottom:'4.6rem', left:'0.6rem', right:'0.6rem', background:'var(--pop)', border:'1px solid var(--border)', borderRadius:'12px', padding:'0.6rem', zIndex:50, boxShadow:'0 -16px 48px rgba(0,0,0,0.4)' }}>

              <p style={{ fontSize:'0.6rem', color:'var(--txt3)', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.1em', padding:'0.2rem 0.4rem 0.4rem', margin:0 }}>Theme</p>

              {/* Main 3 + dropdown toggle */}
              <div style={{ display:'flex', gap:'5px', alignItems:'center', paddingBottom:'0.5rem', marginBottom: themeExpanded ? '0' : '0.4rem', borderBottom: themeExpanded ? 'none' : '1px solid var(--border)' }}>
                {mainThemes.map(t => (
                  <button key={t.id} onClick={() => setTheme(t.id)} style={{
                    flex:1, padding:'6px 3px', borderRadius:'7px', fontSize:'0.6rem', fontWeight:600,
                    display:'flex', flexDirection:'column', alignItems:'center', gap:'3px',
                    border: theme === t.id ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                    background: theme === t.id ? 'var(--soft)' : 'transparent',
                    color: theme === t.id ? 'var(--accent)' : 'var(--txt3)',
                    cursor:'pointer', transition:'all 0.15s', fontFamily:'inherit',
                  }}>
                    <t.icon size={11} />{t.label}
                  </button>
                ))}

                {/* Dropdown button */}
                <button onClick={() => setThemeExpanded(v => !v)} style={{
                  width:'32px', flexShrink:0, padding:'5px 3px', borderRadius:'7px',
                  display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:'3px',
                  border: themeExpanded ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                  background: themeExpanded ? 'var(--soft)' : 'transparent',
                  color: themeExpanded ? 'var(--accent)' : 'var(--txt3)',
                  cursor:'pointer', transition:'all 0.15s', fontFamily:'inherit',
                }}>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'2px' }}>
                    {['#ff6b9d','#00b4ff','#ff0080','#b48c3c'].map(c => (
                      <div key={c} style={{ width:'5px', height:'5px', borderRadius:'50%', background:c }} />
                    ))}
                  </div>
                  <ChevronDown size={9} style={{ transform: themeExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition:'transform 0.2s' }} />
                </button>
              </div>

              {/* Expanded extra themes grid */}
              {themeExpanded && (
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'4px', paddingBottom:'0.5rem', marginBottom:'0.4rem', borderBottom:'1px solid var(--border)', maxHeight:'200px', overflowY:'auto', paddingTop:'0.4rem' }}>
                  {extraThemes.map(t => (
                    <button key={t.id} onClick={() => setTheme(t.id)} style={{
                      padding:'6px 7px', borderRadius:'7px', fontSize:'0.63rem', fontWeight:600,
                      display:'flex', alignItems:'center', gap:'6px',
                      border: theme === t.id ? `1.5px solid ${t.accent}` : '1px solid var(--border)',
                      background: theme === t.id ? `color-mix(in srgb, ${t.accent} 14%, transparent)` : 'var(--bg)',
                      color: theme === t.id ? t.accent : 'var(--txt2)',
                      cursor:'pointer', transition:'all 0.15s', fontFamily:'inherit',
                    }}>
                      <div style={{ width:'12px', height:'12px', borderRadius:'50%', flexShrink:0, background:`linear-gradient(135deg, ${t.accent}, ${t.accent2})`, boxShadow: theme === t.id ? `0 0 6px ${t.accent}99` : 'none' }} />
                      {t.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Menu items */}
              {([
                { icon: Settings,      label: 'Memory & Settings',  color: 'var(--txt2)', action: () => { setPopupOpen(false); setMemOpen(true) } },
                { icon: HelpCircle,    label: 'Quick Guide',        color: 'var(--txt2)', action: () => { setPopupOpen(false); setGuideOpen(true) } },
                { icon: MessageSquare, label: 'Give Feedback',      color: 'var(--txt2)', action: () => { setPopupOpen(false); setFeedbackOpen(true) } },
                { icon: Trash2,        label: 'Clear Chat History', color: 'var(--txt2)', action: () => { setPopupOpen(false); setClearOpen(true) } },
                ...(hasUndo ? [{ icon: Undo2, label: 'Undo Clear History', color: '#22c55e', action: handleUndo }] : []),
                { icon: LogOut,        label: 'Sign Out',           color: '#f87171',     action: () => setShowSignOutConfirm(true) },
              ] as { icon: React.ElementType; label: string; color: string; action: () => void }[]).map(({ icon: Icon, label, color, action }) => (
                <button key={label} onClick={action} style={{ width:'100%', display:'flex', alignItems:'center', gap:'10px', padding:'7px 8px', borderRadius:'7px', fontSize:'0.8rem', color, background:'none', border:'none', cursor:'pointer', textAlign:'left', fontFamily:'inherit', transition:'background 0.15s' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'none')}>
                  <Icon size={13} />{label}
                </button>
              ))}
            </div>
          )}

          {/* Profile row */}
          {!collapsed ? (
            <div onClick={() => router.push(user ? '/profile' : '/auth?mode=login')} style={{ display:'flex', alignItems:'center', gap:'0.6rem', padding:'0.5rem 0.6rem', borderRadius:'10px', border:'1px solid var(--border)', background:'var(--bg-hover)', cursor:'pointer' }}>
              <div style={{ width:'30px', height:'30px', borderRadius:'50%', flexShrink:0, background:'linear-gradient(135deg, var(--accent), var(--accent2))', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:800, fontSize:'0.72rem' }}>
                {displayName[0].toUpperCase()}
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                <p style={{ fontSize:'0.78rem', fontWeight:600, color:'var(--txt)', margin:0 }}>{displayName}</p>
                <p style={{ fontSize:'0.6rem', color:'var(--txt3)', margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{user?.plan || 'Free Plan'}</p>
              </div>
              <button onClick={e => { e.stopPropagation(); setPopupOpen(o => !o) }} style={{ background: popupOpen ? 'var(--soft)' : 'var(--bg-card)', border:`1px solid ${popupOpen ? 'var(--accent)' : 'var(--border)'}`, borderRadius:'5px', cursor:'pointer', color: popupOpen ? 'var(--accent)' : 'var(--txt3)', padding:'3px 5px', display:'flex', alignItems:'center', transition:'all 0.15s', flexShrink:0 }}>
                <ChevronUp size={12} style={{ transform: popupOpen ? 'rotate(0deg)' : 'rotate(180deg)', transition:'transform 0.2s' }} />
              </button>
            </div>
          ) : (
            <div style={{ display:'flex', justifyContent:'center', padding:'0.25rem 0' }}>
              <div onClick={() => router.push(user ? '/profile' : '/auth?mode=login')} style={{ width:'30px', height:'30px', borderRadius:'50%', background:'linear-gradient(135deg, var(--accent), var(--accent2))', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:800, fontSize:'0.72rem', cursor:'pointer' }}>
                {displayName[0].toUpperCase()}
              </div>
            </div>
          )}
        </div>
      </aside>

      <ConfirmDialog
        open={showSignOutConfirm}
        title="Sign out?"
        message="You'll need to log in again to access LAMLA and Practice."
        confirmLabel="Sign out"
        confirmColor="var(--accent)"
        onConfirm={async () => {
          setShowSignOutConfirm(false)
          await signOut()
          router.push('/auth?mode=login')
        }}
        onCancel={() => setShowSignOutConfirm(false)}
      />
    </>
  )
}