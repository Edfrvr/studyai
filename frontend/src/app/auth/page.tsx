'use client'
import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'

function ResendButton({ email }: { email: string }) {
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  const handleResend = async () => {
    setBusy(true)
    await supabase.auth.resend({ type: 'signup', email })
    setBusy(false)
    setSent(true)
    setTimeout(() => setSent(false), 4000)
  }

  return (
    <button onClick={handleResend} disabled={busy || sent} style={{
      background: 'none', border: 'none', color: sent ? '#4caf50' : '#888',
      fontSize: 13, cursor: busy || sent ? 'default' : 'pointer',
      textDecoration: sent ? 'none' : 'underline', padding: 0,
      fontFamily: 'Outfit, sans-serif',
    }}>
      {sent ? 'Sent!' : busy ? 'Sending…' : 'Resend verification email'}
    </button>
  )
}

function AuthForm() {
  const router       = useRouter()
  const searchParams = useSearchParams()
  const { user, loading, signUp, signIn } = useAuth()
  const [isSmall, setIsSmall] = useState(false)
  useEffect(() => {
    const check = () => setIsSmall(window.innerWidth < 400)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  const [mode, setMode]         = useState<'login' | 'signup'>(
    searchParams.get('mode') === 'login' ? 'login' : 'signup'
  )
  const [name, setName]         = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [busy, setBusy]         = useState(false)
  const [showVerify, setShowVerify] = useState(false)
  const [verifyEmail, setVerifyEmail] = useState('')

  const redirectTo = searchParams.get('from') || '/'

  useEffect(() => {
    if (!loading && user) router.replace(redirectTo)
  }, [user, loading, router, redirectTo])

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
    if (!email || !password) { setError('Please fill in all fields'); return }
    if (mode === 'signup' && !name) { setError('Please enter your name'); return }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return }

    setBusy(true)
    try {
      if (mode === 'signup') {
        await signUp(email, password, name)
        setVerifyEmail(email)
        setShowVerify(true)
      } else {
        await signIn(email, password)
        await new Promise(r => setTimeout(r, 100))
        router.replace(redirectTo)
      }
    } catch (e: any) {
      const msg: string = e.message || 'Something went wrong'
      if (msg.toLowerCase().includes('email not confirmed') || msg.toLowerCase().includes('not confirmed')) {
        setVerifyEmail(email)
        setShowVerify(true)
      } else {
        setError(msg)
      }
    } finally {
      setBusy(false)
    }
  }

  if (showVerify) {
    return (
      <div style={{
        background: '#080808', minHeight: '100vh', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        fontFamily: 'Outfit, sans-serif',
      }}>
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, height: 38,
          background: '#fff', display: 'flex', alignItems: 'center',
          paddingLeft: 24, zIndex: 10,
        }}>
          <span
            onClick={() => router.push('/')}
            style={{ fontFamily: 'Unbounded, sans-serif', fontSize: 13, fontWeight: 700, letterSpacing: '-0.02em', cursor: 'pointer' }}
          >
            StudyAI
          </span>
        </div>

        <div style={{ width: '100%', maxWidth: 400, padding: isSmall ? '0 12px' : '0 24px', marginTop: 38 }}>
          <div style={{
            background: '#0e0e0e', border: '1px solid #1c1c1c',
            borderRadius: 16, padding: isSmall ? '32px 20px' : '40px 36px', textAlign: 'center',
          }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✉️</div>
            <h1 style={{ color: '#fff', fontSize: 20, fontWeight: 700, margin: '0 0 8px', letterSpacing: '-0.03em' }}>
              Check your email
            </h1>
            <p style={{ color: '#555', fontSize: 13, margin: '0 0 6px' }}>
              We sent a verification link to
            </p>
            <p style={{ color: '#aaa', fontSize: 13, fontWeight: 600, margin: '0 0 28px' }}>
              {verifyEmail}
            </p>
            <p style={{ color: '#444', fontSize: 12, margin: '0 0 20px', lineHeight: 1.6 }}>
              Click the link in the email to verify your account, then come back to log in.
            </p>

            <ResendButton email={verifyEmail} />

            <div style={{ marginTop: 24, borderTop: '1px solid #1c1c1c', paddingTop: 20 }}>
              <button
                onClick={() => { setShowVerify(false); setMode('login') }}
                style={{
                  background: 'none', border: 'none', color: '#666',
                  fontSize: 12, cursor: 'pointer', fontFamily: 'Outfit, sans-serif',
                }}
              >
                ← Back to Log in
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{
      background: '#080808', minHeight: '100vh', display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      fontFamily: 'Outfit, sans-serif',
    }}>
      {/* Top ribbon */}
      <div style={{
        position: 'fixed', top: 0, left: 0, right: 0, height: 38,
        background: '#fff', display: 'flex', alignItems: 'center',
        paddingLeft: 24, zIndex: 10,
      }}>
        <span
          onClick={() => router.push('/')}
          style={{ fontFamily: 'Unbounded, sans-serif', fontSize: 13, fontWeight: 700, letterSpacing: '-0.02em', cursor: 'pointer' }}
        >
          StudyAI
        </span>
      </div>

      <div style={{ width: '100%', maxWidth: 400, padding: isSmall ? '0 12px' : '0 24px', marginTop: 38 }}>
        <div style={{
          background: '#0e0e0e', border: '1px solid #1c1c1c',
          borderRadius: 16, padding: isSmall ? '32px 20px' : '40px 36px',
        }}>
          <h1 style={{ color: '#fff', fontSize: 22, fontWeight: 700, margin: '0 0 4px', letterSpacing: '-0.03em' }}>
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p style={{ color: '#555', fontSize: 13, margin: '0 0 28px' }}>
            {mode === 'login' ? 'Log in to your StudyAI account' : "Start studying smarter — it's free"}
          </p>

          {/* Mode toggle */}
          <div style={{ display: 'flex', background: '#141414', borderRadius: 8, padding: 3, marginBottom: 24, gap: 3 }}>
            {([['signup', 'Create account'], ['login', 'Log in']] as const).map(([m, label]) => (
              <button key={m} onClick={() => { setMode(m); setError('') }} style={{
                flex: 1, padding: '7px 0', borderRadius: 6, border: 'none',
                cursor: 'pointer', fontSize: 12, fontWeight: 600,
                fontFamily: 'Outfit, sans-serif', transition: 'all 0.15s',
                background: mode === m ? '#fff' : 'transparent',
                color: mode === m ? '#000' : '#555',
              }}>
                {label}
              </button>
            ))}
          </div>

          {/* Fields */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {mode === 'signup' && (
              <div>
                <label style={{ color: '#666', fontSize: 11, fontWeight: 600, letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>FULL NAME</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)}
                  placeholder="Your name" onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                  style={{ width: '100%', padding: '11px 14px', background: '#141414', border: '1px solid #222', borderRadius: 8, color: '#fff', fontSize: 13, fontFamily: 'Outfit, sans-serif', outline: 'none', boxSizing: 'border-box' }} />
              </div>
            )}
            <div>
              <label style={{ color: '#666', fontSize: 11, fontWeight: 600, letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>EMAIL</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@email.com" onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                style={{ width: '100%', padding: '11px 14px', background: '#141414', border: '1px solid #222', borderRadius: 8, color: '#fff', fontSize: 13, fontFamily: 'Outfit, sans-serif', outline: 'none', boxSizing: 'border-box' }} />
            </div>
            <div>
              <label style={{ color: '#666', fontSize: 11, fontWeight: 600, letterSpacing: '0.05em', display: 'block', marginBottom: 6 }}>PASSWORD</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="Min. 6 characters" onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                style={{ width: '100%', padding: '11px 14px', background: '#141414', border: '1px solid #222', borderRadius: 8, color: '#fff', fontSize: 13, fontFamily: 'Outfit, sans-serif', outline: 'none', boxSizing: 'border-box' }} />
            </div>
          </div>

          {error && (
            <p style={{ color: '#ff5555', fontSize: 12, margin: '12px 0 0', padding: '10px 12px', background: '#ff555510', borderRadius: 6 }}>
              {error}
            </p>
          )}

          <button onClick={handleSubmit} disabled={busy} style={{
            width: '100%', marginTop: 20, padding: '13px 0',
            background: busy ? '#333' : '#fff', color: busy ? '#666' : '#000',
            border: 'none', borderRadius: 8, cursor: busy ? 'not-allowed' : 'pointer',
            fontSize: 13, fontWeight: 700, fontFamily: 'Outfit, sans-serif', transition: 'all 0.15s',
          }}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
          </button>

          {mode === 'login' && (
            <p style={{ textAlign: 'center', marginTop: 16, fontSize: 12, color: '#444' }}>
              <a href="/auth/forgot" style={{ color: '#888', textDecoration: 'underline' }}>Forgot password?</a>
            </p>
          )}
        </div>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 11, color: '#333' }}>
          By continuing, you agree to our Terms of Service
        </p>
      </div>
    </div>
  )
}

export default function AuthPage() {
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  )
}
