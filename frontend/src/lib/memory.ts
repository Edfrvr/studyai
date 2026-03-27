export interface Memory {
  name: string
  subjects: string[]
  level: string
  preferences: string
  notes: string
  updatedAt: string
}

const KEY = 'studyai-memory'

export const defaultMemory = (): Memory => ({
  name: '',
  subjects: [],
  level: '',
  preferences: '',
  notes: '',
  updatedAt: '',
})

export function loadMemory(): Memory {
  if (typeof window === 'undefined') return defaultMemory()
  try {
    const saved = localStorage.getItem(KEY)
    return saved ? { ...defaultMemory(), ...JSON.parse(saved) } : defaultMemory()
  } catch { return defaultMemory() }
}

export function saveMemory(mem: Memory) {
  if (typeof window === 'undefined') return
  try {
    mem.updatedAt = new Date().toISOString()
    localStorage.setItem(KEY, JSON.stringify(mem))
  } catch {}
}

export function clearMemory() {
  if (typeof window === 'undefined') return
  try { localStorage.removeItem(KEY) } catch {}
}

export function buildMemoryPrompt(mem: Memory): string {
  const parts: string[] = []
  if (mem.name)            parts.push(`The student's name is ${mem.name}.`)
  if (mem.level)           parts.push(`They are studying at ${mem.level} level.`)
  if (mem.subjects.length) parts.push(`Their subjects include: ${mem.subjects.join(', ')}.`)
  if (mem.preferences)     parts.push(`Their preferences: ${mem.preferences}.`)
  if (mem.notes)           parts.push(`Additional context: ${mem.notes}`)
  return parts.join(' ')
}

export function hasMemory(mem: Memory): boolean {
  return !!(mem.name || mem.subjects.length || mem.level || mem.preferences || mem.notes)
}