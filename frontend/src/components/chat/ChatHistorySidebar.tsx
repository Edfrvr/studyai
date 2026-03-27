'use client'
import { useState, useEffect, useRef, useMemo } from 'react'
import { Plus, MessageSquare, ChevronLeft, MoreHorizontal, Pin, PinOff, Pencil, Trash2, ClipboardList, Download, Search, X } from 'lucide-react'
import {
  getAllChats, deleteChat, renameChat, togglePinChat, clearMessagesInChat,
  isStorageNearLimit, type ChatSession,
} from '@/lib/chatStorage'
import ConfirmDialog from './ConfirmDialog'

interface Props {
  activeChatId: string | null
  onSelectChat: (id: string) => void
  onNewChat: () => void
  collapsed: boolean
  onToggle: () => void
  refreshTrigger: number
  isMobile: boolean
}

function timeGroup(dateStr: string): string {
  const diffDays = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000)
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays <= 7) return 'Previous 7 days'
  return 'Older'
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'now'
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h`
  return `${Math.floor(hrs / 24)}d`
}

const GROUP_ORDER = ['Today', 'Yesterday', 'Previous 7 days', 'Older']

function exportChat(chat: ChatSession) {
  const lines = chat.messages.map(m =>
    `[${m.role === 'user' ? 'You' : 'AI'}] ${new Date(m.timestamp).toLocaleString()}\n${m.content}`
  )
  const txt = `Chat: ${chat.title}\nExported: ${new Date().toLocaleString()}\n${'─'.repeat(50)}\n\n${lines.join('\n\n' + '─'.repeat(30) + '\n\n')}`
  const blob = new Blob([txt], { type: 'text/plain' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${chat.title.replace(/[^a-zA-Z0-9]/g, '_')}.txt`
  a.click()
  URL.revokeObjectURL(a.href)
}

export default function ChatHistorySidebar({
  activeChatId, onSelectChat, onNewChat, collapsed, onToggle, refreshTrigger, isMobile,
}: Props) {
  const [refreshKey, setRefreshKey]   = useState(0)
  const [search, setSearch]           = useState('')
  const [hoveredId, setHoveredId]     = useState<string | null>(null)
  const [menuId, setMenuId]           = useState<string | null>(null)
  const [renamingId, setRenamingId]   = useState<string | null>(null)
  const [renameVal, setRenameVal]     = useState('')
  const [confirmState, setConfirmState] = useState<{
    open: boolean; chatId: string; type: 'delete' | 'clear'
  }>({ open: false, chatId: '', type: 'delete' })

  const menuRef = useRef<HTMLDivElement>(null)
  const refresh = () => setRefreshKey(k => k + 1)

  const chats = useMemo(() => getAllChats(), [refreshKey, refreshTrigger, activeChatId])
  const nearLimit = useMemo(() => isStorageNearLimit(), [refreshKey])

  const filtered = search.trim()
    ? chats.filter(c => c.title.toLowerCase().includes(search.toLowerCase()))
    : chats

  const pinned   = filtered.filter(c => c.pinned)
  const unpinned = filtered.filter(c => !c.pinned)

  const groups: Record<string, ChatSession[]> = {}
  for (const chat of unpinned) {
    const g = timeGroup(chat.updatedAt)
    if (!groups[g]) groups[g] = []
    groups[g].push(chat)
  }

  // Close menu on outside click
  useEffect(() => {
    if (!menuId) return
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuId(null)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuId])

  // Close menu on Escape
  useEffect(() => {
    if (!menuId) return
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuId(null) }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [menuId])

  const handlePin = (id: string) => {
    setMenuId(null)
    togglePinChat(id)
    refresh()
  }

  const handleStartRename = (chat: ChatSession) => {
    setMenuId(null)
    setRenamingId(chat.id)
    setRenameVal(chat.title)
  }

  const handleCommitRename = (id: string) => {
    if (renameVal.trim()) renameChat(id, renameVal)
    setRenamingId(null)
    refresh()
  }

  const handleDelete = (id: string) => {
    setMenuId(null)
    setConfirmState({ open: true, chatId: id, type: 'delete' })
  }

  const handleClear = (id: string) => {
    setMenuId(null)
    setConfirmState({ open: true, chatId: id, type: 'clear' })
  }

  const handleConfirm = () => {
    const { chatId, type } = confirmState
    if (type === 'delete') {
      deleteChat(chatId)
      if (chatId === activeChatId) onNewChat()
    } else {
      clearMessagesInChat(chatId)
    }
    setConfirmState(s => ({ ...s, open: false }))
    refresh()
  }

  const isVisible = !collapsed

  const sidebarStyle: React.CSSProperties = isMobile
    ? {
        position: 'fixed', top: 0, left: 0, bottom: 0, width: '280px', zIndex: 500,
        background: 'var(--bg-sidebar)', borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        transform: isVisible ? 'translateX(0)' : 'translateX(-100%)',
        transition: 'transform 0.22s ease',
        boxShadow: isVisible ? '4px 0 32px rgba(0,0,0,0.4)' : 'none',
      }
    : {
        width: isVisible ? '260px' : '0px',
        minWidth: isVisible ? '260px' : '0px',
        height: '100%',
        background: 'var(--bg-sidebar)',
        borderRight: isVisible ? '1px solid var(--border)' : 'none',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        transition: 'width 0.2s ease, min-width 0.2s ease',
        flexShrink: 0,
      }

  const renderChatItem = (chat: ChatSession) => {
    const isActive     = chat.id === activeChatId
    const isHovered    = hoveredId === chat.id
    const isRenaming   = renamingId === chat.id
    const isMenuOpen   = menuId === chat.id

    return (
      <div
        key={chat.id}
        onClick={() => { if (!isRenaming) { onSelectChat(chat.id); if (isMobile) onToggle() } }}
        onMouseEnter={() => setHoveredId(chat.id)}
        onMouseLeave={() => setHoveredId(null)}
        style={{
          display: 'flex', alignItems: 'center', gap: '7px',
          padding: '6px 8px', cursor: 'pointer', position: 'relative',
          background: isActive ? 'var(--soft)' : isHovered ? 'var(--bg-hover)' : 'transparent',
          borderLeft: `2px solid ${isActive ? 'var(--accent)' : 'transparent'}`,
          transition: 'background 0.1s',
        }}
      >
        <MessageSquare size={13} style={{ color: isActive ? 'var(--accent)' : 'var(--txt3)', flexShrink: 0 }} />

        <div style={{ flex: 1, minWidth: 0 }}>
          {isRenaming ? (
            <input
              autoFocus
              value={renameVal}
              onChange={e => setRenameVal(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleCommitRename(chat.id)
                if (e.key === 'Escape') setRenamingId(null)
              }}
              onBlur={() => handleCommitRename(chat.id)}
              onClick={e => e.stopPropagation()}
              style={{
                width: '100%', background: 'var(--bg-card)',
                border: '1px solid var(--accent)', borderRadius: '4px',
                padding: '1px 5px', fontSize: '0.76rem', fontWeight: 600,
                color: 'var(--txt)', outline: 'none', fontFamily: 'inherit',
              }}
            />
          ) : (
            <div style={{
              fontSize: '0.76rem', fontWeight: isActive ? 600 : 400,
              color: isActive ? 'var(--txt)' : 'var(--txt2)',
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              display: 'flex', alignItems: 'center', gap: '4px',
            }}>
              {chat.pinned && <Pin size={9} style={{ color: 'var(--accent)', flexShrink: 0 }} />}
              {chat.title}
            </div>
          )}
          <div style={{ fontSize: '0.6rem', color: 'var(--txt3)', marginTop: '1px' }}>
            {chat.messages.length} msg{chat.messages.length !== 1 ? 's' : ''} · {timeAgo(chat.updatedAt)}
          </div>
        </div>

        {/* Three-dot menu trigger */}
        {(isHovered || isMenuOpen) && !isRenaming && (
          <div style={{ position: 'relative', flexShrink: 0 }} ref={isMenuOpen ? menuRef : undefined}>
            <button
              onClick={e => { e.stopPropagation(); setMenuId(isMenuOpen ? null : chat.id) }}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--txt3)', padding: '2px 3px', display: 'flex',
                borderRadius: '4px', alignItems: 'center',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'none')}
            >
              <MoreHorizontal size={13} />
            </button>

            {isMenuOpen && (
              <div style={{
                position: 'absolute', right: 0, top: '24px',
                background: 'var(--bg-card)', border: '1px solid var(--border)',
                borderRadius: '9px', padding: '4px', zIndex: 100,
                minWidth: '155px', boxShadow: '0 6px 20px rgba(0,0,0,0.3)',
              }}>
                {([
                  {
                    icon: chat.pinned ? PinOff : Pin,
                    label: chat.pinned ? 'Unpin' : 'Pin',
                    action: () => handlePin(chat.id),
                  },
                  {
                    icon: Pencil,
                    label: 'Rename',
                    action: () => handleStartRename(chat),
                  },
                  {
                    icon: ClipboardList,
                    label: 'Clear messages',
                    action: () => handleClear(chat.id),
                  },
                  {
                    icon: Download,
                    label: 'Export',
                    action: () => { setMenuId(null); exportChat(chat) },
                  },
                  {
                    icon: Trash2,
                    label: 'Delete',
                    action: () => handleDelete(chat.id),
                    danger: true,
                  },
                ] as { icon: React.ElementType; label: string; action: () => void; danger?: boolean }[]).map(({ icon: Icon, label, action, danger }) => (
                  <button
                    key={label}
                    onClick={e => { e.stopPropagation(); action() }}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: '8px',
                      padding: '7px 10px', background: 'none', border: 'none',
                      borderRadius: '6px', cursor: 'pointer', fontFamily: 'inherit',
                      fontSize: '0.76rem', color: danger ? '#f87171' : 'var(--txt2)',
                      textAlign: 'left',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                  >
                    <Icon size={12} />
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      {/* Mobile backdrop */}
      {isMobile && isVisible && (
        <div
          onClick={onToggle}
          style={{ position: 'fixed', inset: 0, zIndex: 499, background: 'rgba(0,0,0,0.5)' }}
        />
      )}

      <div style={sidebarStyle}>

        {/* Header */}
        <div style={{
          padding: '10px 10px 8px', display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', borderBottom: '1px solid var(--border)', flexShrink: 0,
        }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Chats
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              onClick={onNewChat}
              style={{
                display: 'flex', alignItems: 'center', gap: '5px',
                padding: '5px 10px', background: 'var(--accent)', color: 'white',
                border: 'none', borderRadius: '7px', fontSize: '0.72rem',
                fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              <Plus size={12} /> New Chat
            </button>
            <button
              onClick={onToggle}
              style={{
                background: 'none', border: '1px solid var(--border)', borderRadius: '6px',
                padding: '5px 6px', cursor: 'pointer', color: 'var(--txt3)',
                display: 'flex', alignItems: 'center',
              }}
            >
              <ChevronLeft size={13} />
            </button>
          </div>
        </div>

        {/* Search */}
        <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            background: 'var(--bg)', border: '1px solid var(--border)',
            borderRadius: '7px', padding: '5px 9px',
          }}>
            <Search size={11} style={{ color: 'var(--txt3)', flexShrink: 0 }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search chats..."
              style={{
                flex: 1, background: 'none', border: 'none', outline: 'none',
                fontSize: '0.73rem', color: 'var(--txt)', fontFamily: 'inherit',
              }}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--txt3)', padding: 0, display: 'flex' }}
              >
                <X size={11} />
              </button>
            )}
          </div>
        </div>

        {/* Chat list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0' }}>
          {chats.length === 0 ? (
            <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--txt3)', fontSize: '0.73rem', lineHeight: 1.6 }}>
              No conversations yet.<br />Start a new chat!
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: '1.5rem 1rem', textAlign: 'center', color: 'var(--txt3)', fontSize: '0.73rem' }}>
              No chats match "{search}"
            </div>
          ) : (
            <>
              {pinned.length > 0 && (
                <div>
                  <div style={{ padding: '8px 12px 3px', fontSize: '0.59rem', fontWeight: 700, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    📌 Pinned
                  </div>
                  {pinned.map(renderChatItem)}
                </div>
              )}

              {GROUP_ORDER.map(group => {
                const items = groups[group]
                if (!items?.length) return null
                return (
                  <div key={group}>
                    <div style={{ padding: '8px 12px 3px', fontSize: '0.59rem', fontWeight: 700, color: 'var(--txt3)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      {group}
                    </div>
                    {items.map(renderChatItem)}
                  </div>
                )
              })}
            </>
          )}
        </div>

        {/* Footer — storage warning */}
        {nearLimit && (
          <div style={{
            padding: '8px 12px', borderTop: '1px solid var(--border)',
            flexShrink: 0, fontSize: '0.65rem', color: '#f59e0b',
            lineHeight: 1.5,
          }}>
            ⚠ Storage almost full. Delete old chats to free space.
          </div>
        )}
      </div>

      {/* Confirm dialogs */}
      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.type === 'delete' ? 'Delete chat?' : 'Clear messages?'}
        message={
          confirmState.type === 'delete'
            ? 'This chat will be permanently deleted. This cannot be undone.'
            : 'All messages in this chat will be cleared. Attachments are kept.'
        }
        confirmLabel={confirmState.type === 'delete' ? 'Delete' : 'Clear'}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmState(s => ({ ...s, open: false }))}
      />
    </>
  )
}
