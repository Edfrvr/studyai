'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function ResetPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [error, setError]       = useState('')
  const [done, setDone]         = useState(false)
  const [busy, setBusy]         = useState(false)
  const [checking, setChecking] = useState(true)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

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

  useEffect(() => {
    timerRef.current = setTimeout(() => {
      router.replace('/auth/forgot')
    }, 5000)

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session) {
        if (timerRef.current) clearTimeout(timerRef.current)
        setChecking(false)
      }
    })

    return () => {
      subscription.unsubscribe()
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [router])

  const handleSubmit = async () => {
    setError('')
    if (!password || !confirm) { setError('Please fill in both fields'); return }
    if (password !== confirm)  { setError('Passwords do not match'); return }
    if (password.length < 6)   { setError('Password must be at least 6 characters'); return }
    setBusy(true)
    const { error: err } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (err) { setError(err.message); return }
    setDone(true)
    setTimeout(() => router.push('/auth?mode=login'), 2000)
  }

  if (checking) return null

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

          {done ? (
            <>
              <div style={{ fontSize:40, marginBottom:16, textAlign:'center' }}>✓</div>
              <h1 style={{ color:'#fff', fontSize:20, fontWeight:700, margin:'0 0 8px',
                letterSpacing:'-0.03em', textAlign:'center' }}>Password updated!</h1>
              <p style={{ color:'#555', fontSize:13, margin:0, textAlign:'center' }}>
                Redirecting to log in…
              </p>
            </>
          ) : (
            <>
              <h1 style={{ color:'#fff', fontSize:22, fontWeight:700, margin:'0 0 4px',
                letterSpacing:'-0.03em' }}>Set new password</h1>
              <p style={{ color:'#555', fontSize:13, margin:'0 0 28px' }}>
                Choose a new password for your account
              </p>

              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                <div>
                  <label style={{ color:'#666', fontSize:11, fontWeight:600,
                    letterSpacing:'0.05em', display:'block', marginBottom:6 }}>NEW PASSWORD</label>
                  <input type="password" value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                    style={{ width:'100%', padding:'11px 14px', background:'#141414',
                      border:'1px solid #222', borderRadius:8, color:'#fff', fontSize:13,
                      fontFamily:'Outfit, sans-serif', outline:'none', boxSizing:'border-box' }} />
                </div>
                <div>
                  <label style={{ color:'#666', fontSize:11, fontWeight:600,
                    letterSpacing:'0.05em', display:'block', marginBottom:6 }}>CONFIRM PASSWORD</label>
                  <input type="password" value={confirm}
                    onChange={e => setConfirm(e.target.value)}
                    placeholder="Repeat your password"
                    onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                    style={{ width:'100%', padding:'11px 14px', background:'#141414',
                      border:'1px solid #222', borderRadius:8, color:'#fff', fontSize:13,
                      fontFamily:'Outfit, sans-serif', outline:'none', boxSizing:'border-box' }} />
                </div>
              </div>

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
                {busy ? 'Updating…' : 'Update password'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
