'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { LogOut, User } from 'lucide-react'

export default function ProfilePage() {
  const router = useRouter()
  const { user, loading, signOut } = useAuth()

  useEffect(() => {
    if (!loading && !user) router.replace('/auth?mode=login')
  }, [user, loading, router])

  if (loading || !user) return null

  const displayName = user.name || 'Student'
  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  const handleSignOut = async () => {
    await signOut()
    router.push('/auth?mode=login')
  }

  return (
    <div style={{ flex:1, overflowY:'auto', background:'var(--bg)',
      fontFamily:'Outfit, sans-serif', padding: isMobile ? '1.25rem 1rem' : '2rem 1.5rem' }}>
      <div style={{ maxWidth:600, margin:'0 auto' }}>

        {/* Heading */}
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:'2rem' }}>
          <User size={18} color='var(--accent)' />
          <h1 style={{ margin:0, fontSize:'1.1rem', fontWeight:700,
            color:'var(--txt)', letterSpacing:'-0.02em' }}>Your Profile</h1>
        </div>

        {/* Card */}
        <div style={{ background:'var(--bg-card)', border:'1px solid var(--border)',
          borderRadius:16, padding: isMobile ? '1.25rem' : '2rem', display:'flex', flexDirection:'column',
          gap:'1.25rem' }}>

          {/* Avatar + name */}
          <div style={{ display:'flex', alignItems:'center', gap:'1rem' }}>
            <div style={{ width:56, height:56, borderRadius:'50%', flexShrink:0,
              background:'linear-gradient(135deg, var(--accent), var(--accent2))',
              display:'flex', alignItems:'center', justifyContent:'center',
              color:'#fff', fontWeight:800, fontSize:'1.4rem' }}>
              {displayName[0].toUpperCase()}
            </div>
            <div>
              <p style={{ margin:0, fontSize:'1.1rem', fontWeight:700, color:'var(--txt)' }}>
                {displayName}
              </p>
              <p style={{ margin:0, fontSize:'0.8rem', color:'var(--txt3)' }}>
                {user.email}
              </p>
            </div>
          </div>

          <div style={{ borderTop:'1px solid var(--border)' }} />

          {/* Plan */}
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <span style={{ fontSize:'0.8rem', color:'var(--txt2)' }}>Plan</span>
            <span style={{ fontSize:'0.72rem', fontWeight:700, padding:'3px 10px',
              background:'var(--soft)', color:'var(--accent)',
              border:'1px solid color-mix(in srgb, var(--accent) 25%, transparent)',
              borderRadius:999 }}>
              {user.plan === 'free' ? 'Free Plan' : user.plan}
            </span>
          </div>

          {/* Verification status */}
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <span style={{ fontSize:'0.8rem', color:'var(--txt2)' }}>Account status</span>
            <span style={{ fontSize:'0.8rem', fontWeight:600,
              color: user.is_verified ? '#4ade80' : '#f87171' }}>
              {user.is_verified ? 'Email verified ✓' : 'Email not verified'}
            </span>
          </div>

          {/* Member */}
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <span style={{ fontSize:'0.8rem', color:'var(--txt2)' }}>Member</span>
            <span style={{ fontSize:'0.8rem', color:'var(--txt3)' }}>StudyAI</span>
          </div>

          <div style={{ borderTop:'1px solid var(--border)' }} />

          {/* Sign out */}
          <button onClick={handleSignOut} style={{
            padding:'10px 0', borderRadius:8, border:'1px solid #f8717140',
            background:'#f8717110', color:'#f87171', fontSize:'0.85rem',
            fontWeight:700, cursor:'pointer', fontFamily:'Outfit, sans-serif',
            display:'flex', alignItems:'center', justifyContent:'center', gap:8,
            transition:'background 0.15s',
          }}>
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </div>
    </div>
  )
}
