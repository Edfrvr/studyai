// frontend/src/lib/sessions.ts
// All activity tracking for the home page. No demo data — all real.

export interface Session {
  id: string
  name: string          // filename or topic
  date: string          // ISO timestamp
  messageCount: number
  type: 'chat' | 'lamla' | 'practice'
  color: string         // dot colour assigned on creation
}

const SESSIONS_KEY = 'studyai-sessions'
const COLORS = ['#6366f1','#f59e0b','#22c55e','#ec4899','#06b6d4','#a855f7','#f97316','#14b8a6']

// ─── READ ────────────────────────────────────────────────────

export function getSessions(): Session[] {
  try { return JSON.parse(localStorage.getItem(SESSIONS_KEY) || '[]') }
  catch { return [] }
}

// ─── WRITE ───────────────────────────────────────────────────

/** Call this from chat/lamla/practice whenever a message is sent */
export function upsertSession(data: {
  name: string
  messageCount: number
  type: Session['type']
}): void {
  const sessions = getSessions()
  const now  = new Date().toISOString()
  const today = now.slice(0, 10)

  // Same file + same day + same type → just update message count + timestamp
  const idx = sessions.findIndex(
    s => s.name === data.name && s.date.slice(0, 10) === today && s.type === data.type
  )

  if (idx !== -1) {
    sessions[idx].messageCount = data.messageCount
    sessions[idx].date = now
  } else {
    // Pick a colour not used recently
    const recentColors = sessions.slice(0, COLORS.length).map(s => s.color)
    const color = COLORS.find(c => !recentColors.includes(c)) ?? COLORS[sessions.length % COLORS.length]
    sessions.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      color,
      date: now,
      ...data,
    })
  }

  // Cap at 100 entries
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions.slice(0, 100)))
}

// ─── DERIVED DATA ─────────────────────────────────────────────

/** Returns per-day session + message counts for the last N days */
export function getDailyActivity(days = 14): {
  date: string        // 'YYYY-MM-DD'
  sessions: number
  messages: number
}[] {
  const sessions = getSessions()
  const result: Record<string, { sessions: number; messages: number }> = {}

  // Initialise all days to 0
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    result[d.toISOString().slice(0, 10)] = { sessions: 0, messages: 0 }
  }

  for (const s of sessions) {
    const day = s.date.slice(0, 10)
    if (result[day]) {
      result[day].sessions += 1
      result[day].messages += s.messageCount
    }
  }

  return Object.entries(result).map(([date, v]) => ({ date, ...v }))
}

/** This week (Mon–today) vs last week (same span) */
export function getWeekComparison(): {
  thisWeek:  { sessions: number; messages: number; days: { label: string; cur: number; prev: number }[] }
  lastWeek:  { sessions: number; messages: number }
  pctChange: number
} {
  const activity = getDailyActivity(14)
  const thisWeek = activity.slice(7)
  const lastWeek = activity.slice(0, 7)

  const tw = { sessions: 0, messages: 0 }
  const lw = { sessions: 0, messages: 0 }

  const LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
  const days = thisWeek.map((d, i) => {
    tw.sessions += d.sessions
    tw.messages += d.messages
    lw.sessions += lastWeek[i]?.sessions ?? 0
    lw.messages += lastWeek[i]?.messages ?? 0
    return { label: LABELS[new Date(d.date + 'T12:00').getDay() === 0 ? 6 : new Date(d.date + 'T12:00').getDay() - 1], cur: d.sessions, prev: lastWeek[i]?.sessions ?? 0 }
  })

  const pctChange = lw.sessions === 0
    ? (tw.sessions > 0 ? 100 : 0)
    : Math.round(((tw.sessions - lw.sessions) / lw.sessions) * 100)

  return { thisWeek: { ...tw, days }, lastWeek: lw, pctChange }
}

/** Current streak in days (consecutive days with ≥1 session, going back from today) */
export function getStreak(): number {
  const activity = getDailyActivity(60)
  let streak = 0
  // Walk backwards from today
  for (let i = activity.length - 1; i >= 0; i--) {
    if (activity[i].sessions > 0) streak++
    else if (i < activity.length - 1) break // gap found (not today)
    // If today has 0 sessions, we still count backwards from yesterday
  }
  // If today is 0, streak starts from yesterday
  const todayIdx = activity.length - 1
  if (activity[todayIdx].sessions === 0) {
    let s = 0
    for (let i = todayIdx - 1; i >= 0; i--) {
      if (activity[i].sessions > 0) s++
      else break
    }
    return s
  }
  return streak
}

/** Relative time label: "2h ago", "Yesterday", "3d ago" */
export function relativeTime(iso: string): string {
  const now  = Date.now()
  const then = new Date(iso).getTime()
  const diff = now - then
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return mins <= 1 ? 'Just now' : `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days === 1) return 'Yesterday'
  return `${days}d ago`
}