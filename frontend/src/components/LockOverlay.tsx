'use client'
import { useRouter, usePathname } from 'next/navigation'

interface Props {
  feature: string
}

export default function LockOverlay({ feature }: Props) {
  const router   = useRouter()
  const pathname = usePathname()
  const from     = pathname ? `&from=${encodeURIComponent(pathname)}` : ''

  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 50,
      background: 'rgba(8,8,8,0.85)',
      backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'Outfit, sans-serif',
    }}>
      <div style={{
        background: '#0e0e0e', border: '1px solid #1c1c1c',
        borderRadius: 16, padding: '40px 36px', maxWidth: 380,
        width: '90%', textAlign: 'center',
      }}>
        {/* Lock icon */}
        <div style={{
          width: 52, height: 52, borderRadius: '50%',
          background: '#141414', border: '1px solid #222',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 20px', fontSize: 22,
        }}>
          🔒
        </div>

        <h2 style={{ color: '#fff', fontSize: 18, fontWeight: 700, margin: '0 0 8px', letterSpacing: '-0.03em' }}>
          Create an account to use {feature}
        </h2>
        <p style={{ color: '#555', fontSize: 13, margin: '0 0 28px', lineHeight: 1.6 }}>
          Join StudyAI for free and get access to all study tools — LAMLA summaries, practice questions, themes and more.
        </p>

        <button
          onClick={() => router.push(`/auth?mode=signup${from}`)}
          style={{
            width: '100%', padding: '13px 0', background: '#fff',
            color: '#000', border: 'none', borderRadius: 8,
            fontSize: 13, fontWeight: 700, cursor: 'pointer',
            fontFamily: 'Outfit, sans-serif', marginBottom: 10,
          }}
        >
          Create free account
        </button>

        <button
          onClick={() => router.push(`/auth?mode=login${from}`)}
          style={{
            width: '100%', padding: '13px 0', background: 'transparent',
            color: '#555', border: '1px solid #222', borderRadius: 8,
            fontSize: 13, fontWeight: 600, cursor: 'pointer',
            fontFamily: 'Outfit, sans-serif',
          }}
        >
          Log in
        </button>
      </div>
    </div>
  )
}
