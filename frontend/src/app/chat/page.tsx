'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import {
  Send, Plus, X, Loader2, CheckCircle, BookMarked, Zap,
  Download, Eye, EyeOff, FileText, ChevronDown, ChevronRight, Menu, Paperclip,
} from 'lucide-react'
import ChatMessage from '../../components/chat/ChatMessage'
import ChatHistorySidebar from '../../components/chat/ChatHistorySidebar'
import PDFViewer from '../../components/chat/PDFViewer'
import ConfirmDialog from '../../components/chat/ConfirmDialog'
import { useUpload } from '../../hooks/useUpload'
import { useChat } from '../../hooks/useChat'
import { getFileUrl, getSlidePages } from '../../lib/api'
import {
  getActiveChatId, setActiveChatId, createChat, getChat,
  addAttachment, removeAttachment, getViewableSlide,
  isStorageNearLimit, generateId, type ChatSession,
} from '../../lib/chatStorage'

interface SummaryItem { id: string; text: string }
const SUMMARY_KEY = 'studyai-summary'

// ── Upload mode picker popup ──────────────────────────────────────────────────

function UploadMenu({
  onPickView, onPickAI, onClose, hasViewSlide,
}: {
  onPickView: () => void; onPickAI: () => void; onClose: () => void; hasViewSlide: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose() }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [onClose])
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <div ref={ref} style={{
      position: 'absolute', bottom: '50px', left: 0,
      background: 'var(--bg-card)', border: '1px solid var(--border)',
      borderRadius: '12px', padding: '5px', zIndex: 30,
      minWidth: '210px', boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
    }}>
      <button
        onClick={() => { onPickView(); onClose() }}
        disabled={hasViewSlide}
        style={{
          width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
          gap: '2px', padding: '9px 12px', background: 'none', border: 'none',
          borderRadius: '8px', cursor: hasViewSlide ? 'not-allowed' : 'pointer',
          fontFamily: 'inherit', textAlign: 'left', opacity: hasViewSlide ? 0.45 : 1,
          transition: 'background 0.1s',
        }}
        onMouseEnter={e => { if (!hasViewSlide) e.currentTarget.style.background = 'var(--bg-hover)' }}
        onMouseLeave={e => (e.currentTarget.style.background = 'none')}
        title={hasViewSlide ? 'Remove current slide first' : ''}
      >
        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--txt)' }}>📄 Upload &amp; View Slide</span>
        <span style={{ fontSize: '0.67rem', color: 'var(--txt3)' }}>
          {hasViewSlide ? 'Already has a slide — remove it first' : 'Opens in viewer, AI reads all content'}
        </span>
      </button>
      <button
        onClick={() => { onPickAI(); onClose() }}
        style={{
          width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
          gap: '2px', padding: '9px 12px', background: 'none', border: 'none',
          borderRadius: '8px', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
          transition: 'background 0.1s',
        }}
        onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-hover)')}
        onMouseLeave={e => (e.currentTarget.style.background = 'none')}
      >
        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--txt)' }}>📎 Attach File to AI</span>
        <span style={{ fontSize: '0.67rem', color: 'var(--txt3)' }}>No viewer, AI references content</span>
      </button>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function ChatPage() {
  const [activeChatId,         setActiveChatIdState]   = useState<string | null>(null)
  const [chatRefresh,          setChatRefresh]          = useState(0)
  const [chatSidebarCollapsed, setChatSidebarCollapsed] = useState(false)
  const triggerRefresh = () => setChatRefresh(v => v + 1)

  const chat   = useChat(activeChatId)
  const upload = useUpload()

  const inputRef      = useRef<HTMLTextAreaElement>(null)
  const viewFileRef   = useRef<HTMLInputElement>(null)
  const aiFileRef     = useRef<HTMLInputElement>(null)
  const containerRef  = useRef<HTMLDivElement>(null)
  const messagesRef   = useRef<HTMLDivElement>(null)
  const isDragging    = useRef(false)

  const [showSlides,       setShowSlides]       = useState(false)
  const [showSummary,      setShowSummary]      = useState(false)
  const [splitPos,         setSplitPos]         = useState(48)
  const [summary,          setSummary]          = useState<SummaryItem[]>([])
  const [replyQuote,       setReplyQuote]       = useState<string | null>(null)
  const [isMobile,         setIsMobile]         = useState(false)
  const [showScrollBtn,    setShowScrollBtn]    = useState(false)
  const [isDraggingState,  setIsDraggingState]  = useState(false)
  const [showUploadMenu,   setShowUploadMenu]   = useState(false)
  const [storageWarning,   setStorageWarning]   = useState(false)
  const [pendingUploadType, setPendingUploadType] = useState<'view' | 'ai' | null>(null)

  // Current chat from storage (for derived data)
  const currentChat = activeChatId ? getChat(activeChatId) : null
  const viewSlide   = currentChat ? currentChat.attachments.find(a => a.type === 'view') : null
  const aiSlides    = currentChat ? currentChat.attachments.filter(a => a.type === 'ai') : []
  const hasFile     = !!viewSlide

  // ── On mount: init active chat ───────────────────────────────────────────
  useEffect(() => {
    const existingId = getActiveChatId()
    if (existingId && getChat(existingId)) {
      setActiveChatIdState(existingId)
      const c = getChat(existingId)!
      const vs = c.attachments.find(a => a.type === 'view')
      if (vs) {
        upload.restore(vs.sessionId, vs.fileName)
        setShowSlides(true)
      }
    } else {
      const newChat = createChat()
      setActiveChatIdState(newChat.id)
      triggerRefresh()
    }
    setStorageWarning(isStorageNearLimit())
  }, [])

  // ── Summary persistence ──────────────────────────────────────────────────
  useEffect(() => {
    try { const s = localStorage.getItem(SUMMARY_KEY); if (s) setSummary(JSON.parse(s)) } catch {}
  }, [])
  useEffect(() => {
    try { localStorage.setItem(SUMMARY_KEY, JSON.stringify(summary)) } catch {}
  }, [summary])

  // ── Responsive ──────────────────────────────────────────────────────────
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  // ── Scroll: streaming chunks ─────────────────────────────────────────────
  useEffect(() => {
    const scroll = () => { if (messagesRef.current) messagesRef.current.scrollTop = messagesRef.current.scrollHeight }
    window.addEventListener('chat-scroll', scroll)
    return () => window.removeEventListener('chat-scroll', scroll)
  }, [])

  // ── Scroll: new messages ─────────────────────────────────────────────────
  useEffect(() => {
    if (messagesRef.current) messagesRef.current.scrollTop = messagesRef.current.scrollHeight
  }, [chat.entries.length])

  // ── Draggable divider ────────────────────────────────────────────────────
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return
      const rect = containerRef.current.getBoundingClientRect()
      const pct  = ((e.clientX - rect.left) / rect.width) * 100
      setSplitPos(Math.min(Math.max(pct, 15), 80))
    }
    const onUp = () => {
      isDragging.current = false
      setIsDraggingState(false)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup',  onUp)
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
  }, [])

  // ── Keyboard shortcuts ───────────────────────────────────────────────────
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key === 'n') { e.preventDefault(); handleNewChat() }
      if (mod && e.key === '/') { e.preventDefault(); setChatSidebarCollapsed(v => !v) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  // ── Chat management ──────────────────────────────────────────────────────
  const handleNewChat = useCallback(() => {
    const newChat = createChat()
    setActiveChatIdState(newChat.id)
    setActiveChatId(newChat.id)
    setReplyQuote(null)
    setShowSlides(false)
    setShowUploadMenu(false)
    upload.reset()
    chat.reset()
    triggerRefresh()
    if (isMobile) setChatSidebarCollapsed(true)
    if (inputRef.current) { inputRef.current.value = ''; inputRef.current.style.height = '44px' }
  }, [isMobile])

  const handleSelectChat = useCallback((id: string) => {
    setActiveChatIdState(id)
    setActiveChatId(id)
    setReplyQuote(null)
    setShowUploadMenu(false)
    const c = getChat(id)
    if (c) {
      const vs = c.attachments.find(a => a.type === 'view')
      if (vs) {
        upload.restore(vs.sessionId, vs.fileName)
        setShowSlides(true)
      } else {
        upload.reset()
        setShowSlides(false)
      }
    }
    if (isMobile) setChatSidebarCollapsed(true)
    setTimeout(() => {
      if (messagesRef.current) messagesRef.current.scrollTop = messagesRef.current.scrollHeight
    }, 50)
  }, [isMobile])

  // ── File upload completion handler ───────────────────────────────────────
  useEffect(() => {
    if (!upload.session || !activeChatId || !pendingUploadType) return
    const attachment = {
      id: generateId('att'),
      fileName: upload.session.filename,
      sessionId: upload.session.session_id,
      type: pendingUploadType,
      addedAt: new Date().toISOString(),
    }
    addAttachment(activeChatId, attachment)
    setPendingUploadType(null)
    triggerRefresh()
    setStorageWarning(isStorageNearLimit())
  }, [upload.session])

  // ── Send ─────────────────────────────────────────────────────────────────
  const handleSend = async () => {
    const val = inputRef.current?.value.trim()
    if (!val || chat.loading || !activeChatId) return

    const sid = currentChat?.attachments.find(a => a.type === 'view')?.sessionId ?? ''

    if (replyQuote && sid) {
      try {
        const pages   = await getSlidePages(sid)
        const fullText = pages.pages.map((p: any) => `[Slide ${p.page}]\n${p.text}`).join('\n\n')
        const aiMsg   = `You have full access to the student's slides:\n\n${fullText}\n\n---\nThe student selected this specific text:\n"${replyQuote}"\n\nTheir question: ${val}`
        chat.sendWithDisplay(aiMsg, `QUOTE::${replyQuote}::ENDQUOTE\n${val}`, sid)
      } catch {
        chat.sendWithDisplay(
          `The student selected this text from their slides:\n"${replyQuote}"\n\nTheir question: ${val}`,
          `QUOTE::${replyQuote}::ENDQUOTE\n${val}`,
          sid
        )
      }
    } else {
      chat.send(val, sid || undefined)
    }

    if (inputRef.current) { inputRef.current.value = ''; inputRef.current.style.height = '44px' }
    setReplyQuote(null)
    triggerRefresh()
    setStorageWarning(isStorageNearLimit())
  }

  // ── Notes ────────────────────────────────────────────────────────────────
  const downloadNotes = () => {
    const txt  = summary.map((n, i) => `${i + 1}. ${n.text}`).join('\n\n')
    const blob = new Blob([`STUDY NOTES\n${'─'.repeat(40)}\n\n${txt}`], { type: 'text/plain' })
    const a    = document.createElement('a')
    a.href     = URL.createObjectURL(blob)
    a.download = 'study-notes.txt'
    a.click()
  }

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div style={{ height: '100%', width: '100%', display: 'flex', overflow: 'hidden', background: 'var(--bg)', position: 'relative' }}>

      {/* Hidden file inputs */}
      <input ref={viewFileRef} type="file" accept=".pdf,.pptx" style={{ display: 'none' }}
        onChange={e => {
          const f = e.target.files?.[0]
          if (f) { setPendingUploadType('view'); upload.handleUpload(f); setShowSlides(true) }
          e.target.value = ''
        }}
      />
      <input ref={aiFileRef} type="file" accept=".pdf,.pptx" style={{ display: 'none' }}
        onChange={e => {
          const f = e.target.files?.[0]
          if (f) { setPendingUploadType('ai'); upload.handleUpload(f) }
          e.target.value = ''
        }}
      />

      {/* ── HISTORY SIDEBAR ── */}
      <ChatHistorySidebar
        activeChatId={activeChatId}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        collapsed={chatSidebarCollapsed}
        onToggle={() => setChatSidebarCollapsed(v => !v)}
        refreshTrigger={chatRefresh}
        isMobile={isMobile}
      />

      {/* Expand toggle when collapsed (desktop) */}
      {chatSidebarCollapsed && !isMobile && (
        <button
          onClick={() => setChatSidebarCollapsed(false)}
          style={{ position: 'absolute', top: '12px', left: '6px', zIndex: 10, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '6px', padding: '5px', cursor: 'pointer', color: 'var(--txt3)', display: 'flex', alignItems: 'center' }}
        >
          <ChevronRight size={13} />
        </button>
      )}

      {/* ── MAIN AREA ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>

        {/* TOP BAR */}
        <div style={{ padding: '0.5rem 0.85rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '0.6rem', flexShrink: 0, background: 'var(--bg-sidebar)' }}>

          {isMobile && (
            <button onClick={() => setChatSidebarCollapsed(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--txt3)', display: 'flex', padding: '2px' }}>
              <Menu size={17} />
            </button>
          )}

          <p style={{ margin: 0, fontWeight: 700, fontSize: '0.84rem', color: 'var(--txt)', flex: 1, display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentChat?.title || 'Chat'}
            </span>
            {upload.uploading && (
              <span style={{ fontSize: '0.68rem', color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}>
                <Loader2 size={9} style={{ animation: 'spin 1s linear infinite' }} /> Uploading…
              </span>
            )}
            {viewSlide && !upload.uploading && (
              <span style={{ fontSize: '0.68rem', color: '#34d399', display: 'flex', alignItems: 'center', gap: '3px', flexShrink: 0 }}>
                <CheckCircle size={9} /> {viewSlide.fileName}
              </span>
            )}
          </p>

          {hasFile && !isMobile && (
            <button onClick={() => setShowSlides(v => !v)} style={{ padding: '4px 9px', borderRadius: '7px', border: '1px solid var(--border)', background: showSlides ? 'var(--soft)' : 'transparent', color: showSlides ? 'var(--accent)' : 'var(--txt3)', fontSize: '0.67rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
              {showSlides ? <EyeOff size={11} /> : <Eye size={11} />} {showSlides ? 'Hide' : 'Slides'}
            </button>
          )}
          {hasFile && isMobile && (
            <button onClick={() => setShowSlides(v => !v)} style={{ padding: '4px 9px', borderRadius: '7px', border: '1px solid var(--border)', background: showSlides ? 'var(--soft)' : 'transparent', color: showSlides ? 'var(--accent)' : 'var(--txt3)', fontSize: '0.67rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
              <FileText size={11} /> {showSlides ? 'Chat' : 'PDF'}
            </button>
          )}

          <button onClick={() => setShowSummary(v => !v)} style={{ padding: '4px 9px', borderRadius: '7px', border: '1px solid var(--border)', background: showSummary ? 'var(--soft)' : 'transparent', color: showSummary ? 'var(--accent)' : 'var(--txt3)', fontSize: '0.67rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
            <BookMarked size={11} />
            {!isMobile && 'Notes'}
            {summary.length > 0 && <span style={{ background: 'var(--accent)', color: 'white', borderRadius: '999px', padding: '0 5px', fontSize: '0.57rem', fontWeight: 700 }}>{summary.length}</span>}
          </button>

          {hasFile && (
            <button
              onClick={() => {
                if (viewSlide && activeChatId) {
                  removeAttachment(activeChatId, viewSlide.id)
                  upload.reset()
                  setShowSlides(false)
                  triggerRefresh()
                }
              }}
              style={{ padding: '4px 7px', borderRadius: '7px', border: '1px solid rgba(248,113,113,0.25)', color: '#f87171', background: 'transparent', fontSize: '0.67rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px', fontFamily: 'inherit', flexShrink: 0 }}
            >
              <X size={10} /> {!isMobile && 'Remove'}
            </button>
          )}
        </div>

        {/* AI attachment badges */}
        {aiSlides.length > 0 && (
          <div style={{ padding: '4px 12px', borderBottom: '1px solid var(--border)', display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center', background: 'var(--bg-sidebar)', flexShrink: 0 }}>
            <span style={{ fontSize: '0.62rem', color: 'var(--txt3)', fontWeight: 600 }}>AI context:</span>
            {aiSlides.map(a => (
              <span key={a.id} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.62rem', background: 'color-mix(in srgb, var(--accent) 8%, transparent)', color: 'var(--accent)', borderRadius: '999px', padding: '2px 8px' }}>
                <Paperclip size={9} />{a.fileName}
                <button
                  onClick={() => { if (activeChatId) { removeAttachment(activeChatId, a.id); triggerRefresh() } }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', padding: 0, display: 'flex', marginLeft: '2px' }}
                >
                  <X size={9} />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Storage warning */}
        {storageWarning && (
          <div style={{ padding: '6px 14px', background: 'color-mix(in srgb, #f59e0b 10%, transparent)', borderBottom: '1px solid color-mix(in srgb, #f59e0b 20%, transparent)', fontSize: '0.7rem', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
            <span>Storage almost full. Consider deleting old chats.</span>
            <button onClick={() => setStorageWarning(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#f59e0b', padding: 0 }}><X size={11} /></button>
          </div>
        )}

        {/* ── BODY ── */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          <div
            ref={containerRef}
            style={{ flex: 1, display: 'flex', flexDirection: isMobile ? 'column' : 'row', overflow: 'hidden', position: 'relative' }}
          >

            {/* PDF Viewer */}
            {hasFile && showSlides && viewSlide && (
              <>
                <div style={{ width: isMobile ? '100%' : `${splitPos}%`, height: isMobile ? '40%' : '100%', flexShrink: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative' }}>
                  <PDFViewer
                    url={getFileUrl(viewSlide.sessionId)}
                    onAskAI={(text) => { setReplyQuote(text); if (isMobile) setShowSlides(false); setTimeout(() => inputRef.current?.focus(), 50) }}
                    onAddNote={(text) => { setSummary(prev => [...prev, { id: Date.now().toString(), text }]); setShowSummary(true) }}
                  />
                  {isDraggingState && (
                    <div style={{ position: 'absolute', inset: 0, zIndex: 50, cursor: 'col-resize' }} />
                  )}
                </div>
                {!isMobile && (
                  <div
                    onMouseDown={() => { isDragging.current = true; setIsDraggingState(true); document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none' }}
                    style={{ width: '5px', flexShrink: 0, cursor: 'col-resize', background: 'var(--border)', transition: 'background 0.15s', zIndex: 10 }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--accent)')}
                    onMouseLeave={e => { if (!isDragging.current) e.currentTarget.style.background = 'var(--border)' }}
                  />
                )}
              </>
            )}

            {/* Chat panel */}
            <div style={{ flex: 1, display: isMobile && showSlides ? 'none' : 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>

              {/* Messages */}
              <div style={{ flex: 1, position: 'relative', overflow: 'hidden', minHeight: 0 }}>
                <div
                  ref={messagesRef}
                  style={{ height: '100%', overflowY: 'auto', padding: '16px 16px 100px', display: 'flex', flexDirection: 'column', gap: '2px' }}
                  onScroll={e => {
                    const el = e.currentTarget
                    setShowScrollBtn(el.scrollHeight - el.scrollTop - el.clientHeight > 100)
                  }}
                >
                  {/* Empty state */}
                  {chat.entries.length === 0 && (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '3rem 2rem', gap: '1rem' }}>
                      <div style={{ fontSize: '2.8rem' }}>📚</div>
                      <div>
                        <p style={{ fontWeight: 700, color: 'var(--txt)', fontSize: '1.05rem', margin: '0 0 0.4rem' }}>What would you like to learn?</p>
                        <p style={{ color: 'var(--txt3)', fontSize: '0.78rem', margin: 0, lineHeight: 1.65 }}>
                          {hasFile ? `Your slides are ready — ask anything about "${viewSlide?.fileName}"` : 'Upload your slides or ask any question.'}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '0.25rem' }}>
                        {['Explain a concept', 'Give me examples', 'Quiz me', 'Exam tips'].map(q => (
                          <button key={q}
                            onClick={() => { if (inputRef.current) { inputRef.current.value = q; inputRef.current.focus() } }}
                            style={{ padding: '5px 13px', borderRadius: '999px', border: '1px solid var(--border)', background: 'transparent', color: 'var(--txt3)', fontSize: '0.72rem', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s' }}
                            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)' }}
                            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--txt3)' }}
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {chat.entries.map((e, i) => (
                    <ChatMessage
                      key={e.id}
                      message={e.message}
                      sources={e.sources}
                      isStreaming={e.isStreaming}
                      isLast={i === chat.entries.length - 1}
                      timestamp={e.timestamp}
                      onRegenerate={i === chat.entries.length - 1 && e.message.role === 'assistant' && !e.isStreaming
                        ? chat.regenerate : undefined}
                    />
                  ))}

                  {chat.loading && !chat.entries.some(e => e.isStreaming) && (
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '8px 20px' }}>
                      <div style={{ width: '2px', height: '20px', borderRadius: '2px', background: 'linear-gradient(180deg, var(--accent), transparent)', flexShrink: 0, marginTop: '4px' }} />
                      <div style={{ display: 'flex', gap: '5px', alignItems: 'center', paddingTop: '2px' }}>
                        {[0, 1, 2].map(i => (
                          <div key={i} style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent)', animation: `dot 1.2s ${i * 0.2}s infinite ease-in-out` }} />
                        ))}
                      </div>
                    </div>
                  )}

                  {chat.error && (
                    <p style={{ fontSize: '0.72rem', color: '#f87171', textAlign: 'center', margin: '4px 0' }}>{chat.error}</p>
                  )}
                </div>

                {showScrollBtn && (
                  <button
                    onClick={() => messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: 'smooth' })}
                    style={{ position: 'absolute', bottom: '16px', right: '16px', width: '36px', height: '36px', borderRadius: '50%', background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--txt3)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.2)', zIndex: 10 }}
                  >
                    <ChevronDown size={16} />
                  </button>
                )}
              </div>

              {/* Input area */}
              <div style={{ borderTop: '1px solid var(--border)', background: 'var(--bg-sidebar)', flexShrink: 0 }}>

                {/* Reply quote bar */}
                {replyQuote && (
                  <div style={{ padding: '0.45rem 0.9rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'flex-start', gap: '8px', background: 'var(--bg-card)' }}>
                    <div style={{ width: '3px', background: 'var(--accent)', borderRadius: '3px', alignSelf: 'stretch', flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: '0 0 1px', fontSize: '0.6rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Asking about</p>
                      <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--txt2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {replyQuote.length > 120 ? replyQuote.slice(0, 120) + '…' : replyQuote}
                      </p>
                    </div>
                    <button onClick={() => setReplyQuote(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--txt3)', padding: '2px', display: 'flex', flexShrink: 0 }}
                      onMouseEnter={e => (e.currentTarget.style.color = '#f87171')}
                      onMouseLeave={e => (e.currentTarget.style.color = 'var(--txt3)')}>
                      <X size={12} />
                    </button>
                  </div>
                )}

                {/* Input row */}
                <div style={{ padding: '0.5rem 0.75rem', display: 'flex', gap: '8px', alignItems: 'flex-end' }}>

                  {/* Plus / upload button */}
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    {showUploadMenu && (
                      <UploadMenu
                        hasViewSlide={!!viewSlide}
                        onPickView={() => viewFileRef.current?.click()}
                        onPickAI={() => aiFileRef.current?.click()}
                        onClose={() => setShowUploadMenu(false)}
                      />
                    )}
                    <button
                      onClick={() => setShowUploadMenu(v => !v)}
                      title="Attach file"
                      style={{ width: '36px', height: '36px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--txt3)', transition: 'all 0.15s', position: 'relative' }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)' }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--txt3)' }}
                    >
                      {upload.uploading
                        ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} />
                        : <Plus size={16} />}
                      {(hasFile || aiSlides.length > 0) && !upload.uploading && (
                        <span style={{ position: 'absolute', top: '2px', right: '2px', width: '7px', height: '7px', borderRadius: '50%', background: '#34d399', border: '1.5px solid var(--bg-sidebar)' }} />
                      )}
                    </button>
                  </div>

                  <textarea
                    ref={inputRef}
                    rows={1}
                    placeholder={
                      replyQuote ? 'Type your question about the selected text…'
                      : hasFile ? 'Ask anything about your slides…'
                      : 'Ask me anything…'
                    }
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() } }}
                    onChange={e => {
                      e.target.style.height = '44px'
                      e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px'
                      e.target.style.overflowY = e.target.scrollHeight > 200 ? 'auto' : 'hidden'
                    }}
                    style={{ flex: 1, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '20px', padding: '10px 16px', fontSize: '0.88rem', color: 'var(--txt)', outline: 'none', fontFamily: 'inherit', resize: 'none', height: '44px', minHeight: '44px', maxHeight: '200px', overflowY: 'hidden', lineHeight: '1.5', transition: 'border-color 0.15s' }}
                    onFocus={e => (e.target.style.borderColor = 'var(--accent)')}
                    onBlur={e => (e.target.style.borderColor = 'var(--border)')}
                  />

                  <button onClick={handleSend} disabled={chat.loading}
                    style={{ width: '36px', height: '36px', flexShrink: 0, background: 'var(--accent)', border: 'none', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', opacity: chat.loading ? 0.5 : 1, transition: 'opacity 0.15s' }}>
                    <Send size={14} color="white" />
                  </button>
                </div>

                {upload.error && <p style={{ fontSize: '0.67rem', color: '#f87171', margin: '0 0.9rem 0.5rem' }}>{upload.error}</p>}
              </div>
            </div>

          </div>

          {/* Notes panel */}
          {showSummary && (
            <div style={isMobile
              ? { position: 'fixed', inset: 0, zIndex: 300, display: 'flex', flexDirection: 'column', background: 'var(--bg-sidebar)' }
              : { width: '255px', flexShrink: 0, borderLeft: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--bg-sidebar)' }
            }>
              <div style={{ padding: '0.6rem 0.9rem', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BookMarked size={13} color="var(--accent)" />
                <span style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--txt)', flex: 1 }}>Notes</span>
                <button onClick={downloadNotes} disabled={summary.length === 0} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--txt3)', display: 'flex', padding: '2px' }}>
                  <Download size={13} />
                </button>
                <button onClick={() => setShowSummary(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--txt3)', display: 'flex', padding: '2px' }}>
                  <X size={14} />
                </button>
              </div>
              <div style={{ flex: 1, overflowY: 'auto', padding: '0.75rem' }}>
                {summary.length === 0 ? (
                  <p style={{ fontSize: '0.73rem', color: 'var(--txt3)', textAlign: 'center', marginTop: '2rem', lineHeight: 1.6 }}>
                    No notes yet.<br />Select text in the PDF viewer to add notes.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {summary.map((n, i) => (
                      <div key={n.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', padding: '8px 10px', display: 'flex', gap: '6px' }}>
                        <span style={{ fontSize: '0.6rem', color: 'var(--accent)', fontWeight: 700, marginTop: '2px', flexShrink: 0 }}>{i + 1}</span>
                        <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--txt2)', lineHeight: 1.55, flex: 1 }}>{n.text}</p>
                        <button onClick={() => setSummary(prev => prev.filter(x => x.id !== n.id))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--txt3)', padding: '1px', display: 'flex', alignItems: 'flex-start', flexShrink: 0 }}>
                          <X size={10} />
                        </button>
                      </div>
                    ))}
                    <button onClick={() => setShowSummary(false)} style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '5px', justifyContent: 'center', padding: '8px', background: 'var(--accent)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, fontFamily: 'inherit' }}>
                      <Zap size={11} /> Build AI Summary
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes dot  { 0%,80%,100% { transform:scale(0.6); opacity:0.4 } 40% { transform:scale(1); opacity:1 } }
      `}</style>
    </div>
  )
}
