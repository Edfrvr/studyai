'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function ForgotPage() {
  const router = useRouter()
  const [email, setEmail]   = useState('')
  const [error, setError]   = useState('')
  const [sent, setSent]     = useState(false)
  const [busy, setBusy]     = useState(false)

  useEffect(() => {
    const style = document.createElement('style')
    style.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700&family=Unbounded:wght@700&display=swap');
      * { box-sizing: border-box; }
      input::placeholder { color: #333; }
      input:focus { border-color: #444 !important; }
    `
    document.head.appendChild(style)
    return () => { document.head.removeChild(style) }
  }, [])

  const handleSubmit = async () => {
    setError('')
    if (!email) { setError('Please enter your email'); return }
    setBusy(true)
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset`,
    })
    setBusy(false)
    if (err) { setError(err.message); return }
    setSent(true)
  }

  return (
    <div style={{ background:'#080808', minHeight:'100vh', display:'flex',
      alignItems:'center', justifyContent:'center', fontFamily:'Outfit, sans-serif' }}>

      {/* Top ribbon */}
      <div style={{ position:'fixed', top:0, left:0, right:0, height:38,
        background:'#fff', display:'flex', alignItems:'center', paddingLeft:24, zIndex:10 }}>
        <span onClick={() => router.push('/')}
          style={{ fontFamily:'Unbounded, sans-serif', fontSize:13, fontWeight:700,
            letterSpacing:'-0.02em', cursor:'pointer' }}>
          StudyAI
        </span>
      </div>

      <div style={{ width:'100%', maxWidth:400, padding:'0 24px', marginTop:38 }}>
        <div style={{ background:'#0e0e0e', border:'1px solid #1c1c1c',
          borderRadius:16, padding:'40px 36px' }}>

          {sent ? (
            <>
              <div style={{ fontSize:40, marginBottom:16, textAlign:'center' }}>📬</div>
              <h1 style={{ color:'#fff', fontSize:20, fontWeight:700, margin:'0 0 8px',
                letterSpacing:'-0.03em', textAlign:'center' }}>Check your email</h1>
              <p style={{ color:'#555', fontSize:13, margin:'0 0 28px', textAlign:'center' }}>
                We sent a reset link to <strong style={{ color:'#aaa' }}>{email}</strong>
              </p>
              <button onClick={() => router.push('/auth?mode=login')} style={{
                width:'100%', padding:'13px 0', background:'#fff', color:'#000',
                border:'none', borderRadius:8, cursor:'pointer', fontSize:13,
                fontWeight:700, fontFamily:'Outfit, sans-serif' }}>
                Back to Log in
              </button>
            </>
          ) : (
            <>
              <h1 style={{ color:'#fff', fontSize:22, fontWeight:700, margin:'0 0 4px',
                letterSpacing:'-0.03em' }}>Reset your password</h1>
              <p style={{ color:'#555', fontSize:13, margin:'0 0 28px' }}>
                Enter your email and we'll send you a reset link
              </p>

              <label style={{ color:'#666', fontSize:11, fontWeight:600,
                letterSpacing:'0.05em', display:'block', marginBottom:6 }}>EMAIL</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@email.com" onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                style={{ width:'100%', padding:'11px 14px', background:'#141414',
                  border:'1px solid #222', borderRadius:8, color:'#fff', fontSize:13,
                  fontFamily:'Outfit, sans-serif', outline:'none', boxSizing:'border-box' }} />

              {error && (
                <p style={{ color:'#ff5555', fontSize:12, margin:'12px 0 0',
                  padding:'10px 12px', background:'#ff555510', borderRadius:6 }}>
                  {error}
                </p>
              )}

              <button onClick={handleSubmit} disabled={busy} style={{
                width:'100%', marginTop:20, padding:'13px 0',
                background: busy ? '#333' : '#fff', color: busy ? '#666' : '#000',
                border:'none', borderRadius:8, cursor: busy ? 'not-allowed' : 'pointer',
                fontSize:13, fontWeight:700, fontFamily:'Outfit, sans-serif',
                transition:'all 0.15s' }}>
                {busy ? 'Sending…' : 'Send reset link'}
              </button>

              <p style={{ textAlign:'center', marginTop:16, fontSize:12, color:'#444' }}>
                <a href="/auth?mode=login" style={{ color:'#888', textDecoration:'underline' }}>
                  Back to Log in
                </a>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
