'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSessions, getStreak, getWeekComparison, Session } from '../lib/sessions';
import { useAuth } from '@/context/AuthContext';

function useBreakpoint() {
  const [isMobile, setIsMobile] = useState(false)
  const [isPhone, setIsPhone] = useState(false)
  useEffect(() => {
    const check = () => { setIsMobile(window.innerWidth < 768); setIsPhone(window.innerWidth < 480) }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])
  return { isMobile, isPhone }
}

const TYPE_COLORS: Record<string, string> = { chat:'#6366f1', lamla:'#f59e0b', practice:'#22c55e' };
const TYPE_LABELS: Record<string, string> = { chat:'Slide Chat', lamla:'LAMLA', practice:'Practice' };

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return '<1h';
  if (h < 24) return h + 'h';
  const d = Math.floor(h / 24);
  return d === 1 ? '1d' : d + 'd';
}

const SLIDES = [
  { bg:'linear-gradient(120deg,#0d0d1a,#1a1a40)', titleColor:'#e0e0ff', title:['Good morning,','Edwadrr.'], sub:"Upload your slides and start a chat session. Let's conquer today.", btnLabel:'Open Slide Chat →', btnColor:'rgba(99,102,241,0.15)', btnBorder:'rgba(99,102,241,0.3)', btnText:'#818cf8', path:'/chat' },
  { bg:'linear-gradient(120deg,#0a1a10,#1a3a20)', titleColor:'#d0ffd8', title:['Up this week.','Keep going.'], sub:"Your sessions are adding up. LAMLA is a great way to cover more topics fast.", btnLabel:'Try LAMLA →', btnColor:'rgba(34,197,94,0.12)', btnBorder:'rgba(34,197,94,0.25)', btnText:'#4ade80', path:'/lamla' },
  { bg:'linear-gradient(120deg,#1a0800,#3d1800)', titleColor:'#fff5d0', title:['Space it','out. Recall more.'], sub:'Short daily sessions beat cramming. Use Practice every day for maximum retention.', btnLabel:'Open Practice →', btnColor:'rgba(245,158,11,0.12)', btnBorder:'rgba(245,158,11,0.25)', btnText:'#fcd34d', path:'/practice' },
  { bg:'linear-gradient(120deg,#0a0d18,#1a1f3a)', titleColor:'#dde8ff', title:['Ask AI to','draw it.'], sub:'Type "draw a diagram of..." in Slide Chat for instant visual explanations.', btnLabel:'Open Slide Chat →', btnColor:'rgba(14,165,233,0.12)', btnBorder:'rgba(14,165,233,0.25)', btnText:'#38bdf8', path:'/chat' },
];

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();
  const { isMobile, isPhone } = useBreakpoint();
  const [slide, setSlide] = useState(0);
  const [tab, setTab] = useState<'week'|'month'>('week');
  const [sessions, setSessions] = useState<Session[]>([]);
  const [streak, setStreak] = useState(0);
  const [weekStats, setWeekStats] = useState({ sessions:0, messages:0, prevSessions:0 });
  const [weekData, setWeekData] = useState<{label:string;cur:number;prev:number}[]>(
    Array.from({length:7},(_,i)=>({label:['M','T','W','T','F','S','S'][i],cur:0,prev:0}))
  );
  const timerRef = useRef<ReturnType<typeof setTimeout>|null>(null);
  const progRef = useRef<HTMLDivElement>(null);


  useEffect(() => {
    setSessions(getSessions().slice(0, 8));
    setStreak(getStreak());
    const cmp = getWeekComparison();
    setWeekStats({ sessions: cmp.thisWeek.sessions, messages: cmp.thisWeek.messages, prevSessions: cmp.lastWeek.sessions });
    setWeekData(cmp.thisWeek.days);
  }, []);

  const goSlide = (n: number) => {
    setSlide(n);
    if (progRef.current) {
      progRef.current.style.animation = 'none';
      void progRef.current.offsetWidth;
      progRef.current.style.animation = 'bprog 5s linear forwards';
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => goSlide((n + 1) % 4), 5000);
  };

  useEffect(() => {
    goSlide(0);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  const chartData = tab === 'week' ? weekData : [
    { label:'W1', cur: Math.max(0, weekStats.prevSessions), prev: Math.max(0, weekStats.prevSessions - 1) },
    { label:'W2', cur: weekStats.sessions, prev: weekStats.prevSessions },
    { label:'W3', cur: Math.max(0, weekStats.sessions - 1), prev: weekStats.prevSessions },
    { label:'W4', cur: weekStats.sessions + 1, prev: weekStats.prevSessions + 1 },
  ];
  const maxBar = Math.max(...chartData.map(d => Math.max(d.cur, d.prev)), 1);
  const sDiff = Math.max(0, weekStats.sessions - weekStats.prevSessions);

  return (
    <div style={{ height:'100%', width:'100%', display:'flex', flexDirection:'column', overflow:'hidden', background:'var(--bg)', fontFamily:"'Outfit',sans-serif" }}>

      {/* Greeting header */}
      <div style={{ padding:'0.65rem 1.25rem', borderBottom:'1px solid var(--border)', flexShrink:0, display:'flex', alignItems:'center', gap:10 }}>
        <span style={{ fontFamily:"'Unbounded',sans-serif", fontSize:'0.6rem', fontWeight:700, color:'var(--txt)' }}>
          Welcome back, {user?.name || 'Student'}
        </span>
        <span style={{ fontSize:'0.58rem', color:'var(--txt)', opacity:0.35, marginLeft:'auto' }}>
          {new Date().toLocaleDateString('en-US', { weekday:'short', month:'long', day:'numeric', year:'numeric' })}
        </span>
      </div>

      {/* Body: left + right */}
      <div style={{ flex:1, width:'100%', display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 300px', overflow: isMobile ? 'auto' : 'hidden' }}>

        {/* LEFT: hero + chart + stats */}
        <div style={{ borderRight: isMobile ? 'none' : '1px solid var(--border)', borderBottom: isMobile ? '1px solid var(--border)' : 'none', display:'flex', flexDirection:'column', overflow: isMobile ? 'visible' : 'hidden' }}>

          {/* SLIDESHOW */}
          <div style={{ position:'relative', height: isMobile ? 180 : 220, flexShrink:0, overflow:'hidden', borderBottom:'1px solid var(--border)' }}>
            {SLIDES.map((s, i) => (
              <div key={i} style={{ position:'absolute', inset:0, opacity: i===slide ? 1 : 0, transition:'opacity 0.9s', display:'flex', flexDirection:'column', justifyContent:'flex-end', padding: isMobile ? '1.1rem' : '1.75rem', background:s.bg }}>
                <div style={{ fontFamily:"'Space Mono',monospace", fontSize:'0.5rem', color:'rgba(255,255,255,0.25)', marginBottom:'0.5rem' }}>
                  {String(i+1).padStart(2,'0')} / 04
                </div>
                <div style={{ fontFamily:"'Fraunces',serif", fontSize: isPhone ? '1.2rem' : isMobile ? '1.4rem' : '2.2rem', fontWeight:900, lineHeight:1, letterSpacing:'-0.03em', marginBottom:'0.5rem', color:s.titleColor }}>
                  {s.title[0]}<br/>{i === 0 ? (user?.name ? user.name + '.' : 'there.') : s.title[1]}
                </div>
                <div style={{ fontSize:'0.68rem', color:'rgba(255,255,255,0.45)', lineHeight:1.5, maxWidth:380, marginBottom:'0.85rem' }}>{s.sub}</div>
                <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                  <button
                    style={{ padding:'6px 16px', borderRadius:5, fontSize:'0.62rem', fontWeight:700, cursor:'pointer', display:'inline-flex', alignItems:'center', gap:5, border:`1px solid ${s.btnBorder}`, background:s.btnColor, color:s.btnText }}
                    onClick={() => router.push(s.path)}
                  >
                    {s.btnLabel}
                  </button>
                  <div style={{ display:'flex', gap:5, marginLeft:'auto' }}>
                    {[0,1,2,3].map(n => (
                      <button key={n} onClick={() => goSlide(n)} style={{ width: n===slide ? 16 : 5, height:5, borderRadius: n===slide ? 3 : '50%', background: n===slide ? s.btnText : 'rgba(255,255,255,0.2)', cursor:'pointer', transition:'all 0.3s', border:'none', padding:0 }} />
                    ))}
                  </div>
                </div>
              </div>
            ))}
            <div ref={progRef} style={{ position:'absolute', bottom:0, left:0, height:2, background:'linear-gradient(90deg,#6366f1,#8b5cf6)', zIndex:5, animation:'bprog 5s linear forwards' }} />
          </div>

          {/* CHART */}
          <div style={{ flex:1, padding:'1rem 1.25rem', display:'flex', flexDirection:'column', gap:'0.7rem', overflow:'hidden' }}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ fontFamily:"'Unbounded',sans-serif", fontSize:'0.6rem', fontWeight:700, color:'var(--txt)' }}>Activity</div>
              <div style={{ display:'flex', border:'1px solid var(--border)', borderRadius:6, overflow:'hidden', marginLeft:'auto' }}>
                {(['week','month'] as const).map(t => (
                  <button key={t} onClick={() => setTab(t)} style={{ padding:'4px 10px', fontSize:'0.58rem', fontWeight:700, color: tab===t ? 'var(--txt)' : 'var(--txt)', opacity: tab===t ? 1 : 0.35, cursor:'pointer', background: tab===t ? 'var(--border)' : 'transparent', border:'none', fontFamily:"'Outfit',sans-serif" }}>
                    {t.charAt(0).toUpperCase()+t.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ flex:1, display:'flex', flexDirection:'column', gap:4, minHeight:0 }}>
              {chartData.map((d, i) => {
                const cp = Math.round((d.cur / maxBar) * 100);
                const lp = Math.round((d.prev / maxBar) * 100);
                const up = d.cur >= d.prev;
                return (
                  <div key={i} style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <div style={{ fontSize:'0.6rem', color:'var(--txt)', opacity:0.4, fontWeight:600, width:28, textAlign:'right', flexShrink:0 }}>{d.label.slice(0,3)}</div>
                    <div style={{ flex:1, height:14, background:'var(--border)', borderRadius:3, overflow:'visible', position:'relative' }}>
                      <div style={{ position:'absolute', top:0, left:0, height:'100%', width:lp+'%', background:'var(--border)', borderRadius:3, opacity:0.6 }} />
                      <div style={{ position:'absolute', top:0, left:0, height:'100%', width:cp+'%', background: up ? 'linear-gradient(90deg,#4f46e5,#818cf8)' : '#6366f1', borderRadius:3, zIndex:1, transition:'width 0.7s cubic-bezier(0.34,1.56,0.64,1)' }} />
                    </div>
                    <div style={{ fontSize:'0.58rem', color:'var(--txt)', opacity:0.35, fontFamily:"'Space Mono',monospace", width:20, flexShrink:0 }}>{d.cur}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* STATS */}
          <div style={{ display:'flex', flexWrap: isPhone ? 'wrap' : 'nowrap', borderTop:'1px solid var(--border)', flexShrink:0 }}>
            {[
              { n: weekStats.sessions, l:'Sessions', d:`↑ +${sDiff} this week`, last:false },
              { n: weekStats.messages, l:'Messages', d:'this week', last:false },
              { n: streak, l:'Streak', d: streak > 0 ? '🔥 Keep going' : 'Start today', last:true },
            ].map((s, i) => (
              <div key={i} style={{ flex: isPhone ? '1 0 50%' : 1, padding:'0.65rem 1rem', borderRight: (isPhone || s.last) ? 'none' : '1px solid var(--border)', borderBottom: isPhone ? '1px solid var(--border)' : 'none' }}>
                <div style={{ fontFamily:"'Unbounded',sans-serif", fontSize:'1.15rem', fontWeight:700, color:'var(--txt)', marginBottom:1 }}>{s.n}</div>
                <div style={{ fontSize:'0.5rem', textTransform:'uppercase', letterSpacing:'0.1em', color:'var(--txt)', opacity:0.25, fontWeight:700, marginBottom:3 }}>{s.l}</div>
                <div style={{ fontSize:'0.55rem', fontWeight:700, color:'#4ade80' }}>{s.d}</div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: recent sessions */}
        <div style={{ display:'flex', flexDirection:'column', background:'var(--bg)' }}>
          <div style={{ padding:'0.75rem 1rem', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center' }}>
            <div style={{ fontFamily:"'Unbounded',sans-serif", fontSize:'0.58rem', fontWeight:700, color:'var(--txt)' }}>Recent Sessions</div>
          </div>
          {/* On mobile: horizontal scroll row; on desktop: vertical list */}
          <div style={{ flex: isMobile ? undefined : 1, overflowY: isMobile ? 'hidden' : 'auto', overflowX: isMobile ? 'auto' : 'hidden', display: isMobile ? 'flex' : 'block', flexDirection: isMobile ? 'row' : undefined, gap: isMobile ? '0' : undefined, padding: isMobile ? '0.5rem' : undefined }}>
            {sessions.length === 0 ? (
              <div style={{ padding:'2rem 1rem', textAlign:'center', fontSize:'0.65rem', color:'var(--txt)', opacity:0.3, minWidth: isMobile ? '200px' : undefined }}>
                No sessions yet.<br/>Start chatting to begin.
              </div>
            ) : sessions.map((s, i) => {
              const color = TYPE_COLORS[s.type] || '#666';
              return (
                <div key={i} style={{ padding:'0.8rem 1rem', borderBottom: isMobile ? 'none' : '1px solid var(--border)', borderRight: isMobile ? '1px solid var(--border)' : 'none', cursor:'pointer', display:'flex', flexDirection:'column', gap:3, flexShrink: isMobile ? 0 : undefined, width: isMobile ? '160px' : undefined }} onClick={() => router.push('/'+s.type)} onMouseEnter={e => (e.currentTarget.style.background = 'rgba(128,128,128,0.06)')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                  <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                    <div style={{ width:6, height:6, borderRadius:'50%', flexShrink:0, background:color, boxShadow:`0 0 5px ${color}88` }} />
                    <div style={{ fontSize:'0.68rem', fontWeight:600, color:'var(--txt)', flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{s.name}</div>
                    <div style={{ fontSize:'0.52rem', color:'var(--txt)', opacity:0.3, fontFamily:"'Space Mono',monospace", flexShrink:0 }}>{timeAgo(s.date)}</div>
                  </div>
                  <div style={{ display:'flex', gap:6, paddingLeft:13 }}>
                    <span style={{ fontSize:'0.52rem', background:'var(--border)', border:'1px solid var(--border)', color:'var(--txt)', opacity:0.6, padding:'1px 6px', borderRadius:3, fontWeight:700 }}>{s.messageCount} msgs</span>
                    <span style={{ fontSize:'0.52rem', background:'var(--border)', border:'1px solid var(--border)', color:'var(--txt)', opacity:0.6, padding:'1px 6px', borderRadius:3, fontWeight:700 }}>{TYPE_LABELS[s.type] || s.type}</span>
                  </div>
                </div>
              );
            })}
          </div>
          {!isMobile && (
            <div style={{ padding:'0.7rem 1rem', fontSize:'0.6rem', fontWeight:700, color:'var(--txt)', opacity:0.3, display:'flex', alignItems:'center', gap:4, cursor:'pointer', borderTop:'1px solid var(--border)' }} onMouseEnter={e => (e.currentTarget.style.opacity = '1')} onMouseLeave={e => (e.currentTarget.style.opacity = '0.3')}>
              View all sessions →
            </div>
          )}
        </div>

      </div>
      <style>{`@keyframes bprog { 0%{width:0} 100%{width:100%} }`}</style>
    </div>
  );
}
