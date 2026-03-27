// ─── TYPES ───────────────────────────────────────────────────────────────────

export interface StoredMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: string[]
  timestamp: string
}

export interface Attachment {
  id: string
  fileName: string
  sessionId: string   // backend session_id for RAG access
  type: 'view' | 'ai' // 'view' = shown in PDF viewer, 'ai' = context only
  addedAt: string
}

export interface ChatSession {
  id: string
  title: string
  customTitle: boolean  // true = user renamed it manually
  pinned: boolean
  messages: StoredMessage[]
  attachments: Attachment[]
  createdAt: string
  updatedAt: string
}

// ─── CONSTANTS ───────────────────────────────────────────────────────────────

const CHATS_KEY  = 'studyai-chats-v3'
const ACTIVE_KEY = 'studyai-active-chat-v3'

// ─── INTERNAL HELPERS ────────────────────────────────────────────────────────

function getRaw(): ChatSession[] {
  try {
    const d = localStorage.getItem(CHATS_KEY)
    return d ? JSON.parse(d) : []
  } catch { return [] }
}

function save(chats: ChatSession[]): void {
  try { localStorage.setItem(CHATS_KEY, JSON.stringify(chats)) } catch {}
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
}

// ─── READ ─────────────────────────────────────────────────────────────────────

export function getAllChats(): ChatSession[] {
  const chats = getRaw()
  return chats.sort((a, b) => {
    if (a.pinned && !b.pinned) return -1
    if (!a.pinned && b.pinned) return 1
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  })
}

export function getChat(id: string): ChatSession | null {
  return getRaw().find(c => c.id === id) || null
}

export function getActiveChatId(): string | null {
  try { return localStorage.getItem(ACTIVE_KEY) } catch { return null }
}

export function setActiveChatId(id: string | null): void {
  try {
    if (id) localStorage.setItem(ACTIVE_KEY, id)
    else localStorage.removeItem(ACTIVE_KEY)
  } catch {}
}

export function getViewableSlide(chatId: string): Attachment | null {
  const chat = getChat(chatId)
  if (!chat) return null
  return chat.attachments.find(a => a.type === 'view') || null
}

export function getAIAttachments(chatId: string): Attachment[] {
  const chat = getChat(chatId)
  if (!chat) return []
  return chat.attachments.filter(a => a.type === 'ai')
}

export function hasViewableSlide(chatId: string): boolean {
  return getViewableSlide(chatId) !== null
}

// ─── CREATE ───────────────────────────────────────────────────────────────────

export function createChat(): ChatSession {
  const chat: ChatSession = {
    id: generateId('chat'),
    title: 'New Chat',
    customTitle: false,
    pinned: false,
    messages: [],
    attachments: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  const chats = getRaw()
  chats.unshift(chat)
  save(chats)
  setActiveChatId(chat.id)
  return chat
}

// ─── UPDATE ───────────────────────────────────────────────────────────────────

export function updateChat(id: string, updates: Partial<ChatSession>): void {
  const chats = getRaw()
  const idx = chats.findIndex(c => c.id === id)
  if (idx === -1) return
  chats[idx] = { ...chats[idx], ...updates, updatedAt: new Date().toISOString() }
  save(chats)
}

export function addMessage(chatId: string, msg: StoredMessage): void {
  const chats = getRaw()
  const idx = chats.findIndex(c => c.id === chatId)
  if (idx === -1) return
  chats[idx].messages.push(msg)
  chats[idx].updatedAt = new Date().toISOString()

  // Auto-title from first user message (only if not custom-titled)
  if (!chats[idx].customTitle && msg.role === 'user') {
    const userMsgCount = chats[idx].messages.filter(m => m.role === 'user').length
    if (userMsgCount === 1) {
      const viewSlide = chats[idx].attachments.find(a => a.type === 'view')
      if (viewSlide) {
        const name = viewSlide.fileName.replace(/\.[^.]+$/, '')
        chats[idx].title = name.length > 45 ? name.slice(0, 45) + '…' : name
      } else {
        const raw = msg.content.slice(0, 50)
        const trimmed = raw.includes(' ') ? raw.slice(0, raw.lastIndexOf(' ')) : raw
        chats[idx].title = trimmed + (msg.content.length > 50 ? '…' : '')
      }
    }
  }
  save(chats)
}

export function updateLastAssistantMessage(chatId: string, content: string, sources?: string[]): void {
  const chats = getRaw()
  const idx = chats.findIndex(c => c.id === chatId)
  if (idx === -1) return
  const msgs = chats[idx].messages
  for (let i = msgs.length - 1; i >= 0; i--) {
    if (msgs[i].role === 'assistant') {
      msgs[i].content = content
      if (sources) msgs[i].sources = sources
      break
    }
  }
  chats[idx].updatedAt = new Date().toISOString()
  save(chats)
}

export function addAttachment(chatId: string, attachment: Attachment): void {
  const chats = getRaw()
  const idx = chats.findIndex(c => c.id === chatId)
  if (idx === -1) return
  chats[idx].attachments.push(attachment)
  chats[idx].updatedAt = new Date().toISOString()
  // Auto-title from filename for view attachments
  if (attachment.type === 'view' && !chats[idx].customTitle) {
    const name = attachment.fileName.replace(/\.[^.]+$/, '')
    chats[idx].title = name.length > 45 ? name.slice(0, 45) + '…' : name
  }
  save(chats)
}

export function removeAttachment(chatId: string, attachmentId: string): void {
  const chats = getRaw()
  const idx = chats.findIndex(c => c.id === chatId)
  if (idx === -1) return
  chats[idx].attachments = chats[idx].attachments.filter(a => a.id !== attachmentId)
  chats[idx].updatedAt = new Date().toISOString()
  save(chats)
}

// ─── RENAME / PIN / DELETE ────────────────────────────────────────────────────

export function renameChat(id: string, title: string): void {
  updateChat(id, { title: title.trim() || 'New Chat', customTitle: true })
}

export function togglePinChat(id: string): void {
  const chat = getChat(id)
  if (!chat) return
  updateChat(id, { pinned: !chat.pinned })
}

export function deleteChat(id: string): void {
  const chats = getRaw().filter(c => c.id !== id)
  save(chats)
  if (getActiveChatId() === id) setActiveChatId(null)
}

export function clearMessagesInChat(id: string): void {
  const chat = getChat(id)
  if (!chat) return
  updateChat(id, { messages: [] })
}

export function clearAllChats(): void {
  try {
    localStorage.removeItem(CHATS_KEY)
    localStorage.removeItem(ACTIVE_KEY)
  } catch {}
}

// ─── STORAGE UTILS ────────────────────────────────────────────────────────────

export function getStorageUsageBytes(): number {
  let total = 0
  try {
    for (const key in localStorage) {
      if (key.startsWith('studyai-')) {
        total += (localStorage.getItem(key)?.length || 0) * 2
      }
    }
  } catch {}
  return total
}

export function isStorageNearLimit(): boolean {
  return getStorageUsageBytes() > 4 * 1024 * 1024
}
