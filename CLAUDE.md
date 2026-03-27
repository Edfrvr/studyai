# CLAUDE.md

Project knowledge base for StudyAI. Read this before writing any code.

---

## Project Overview

**StudyAI** — AI study companion for university/secondary students.

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 + TypeScript, deployed on Vercel |
| Backend | FastAPI + Python, deployed on Render |
| Database | Supabase PostgreSQL (transaction pooler) |
| Auth | Supabase Auth (ES256 JWKS) |
| Storage | Supabase Storage (`slides` bucket, public) |
| AI | Groq API — LLaMA 3.3 70B via OpenAI-compatible client |

Config supports future switch to Anthropic or Gemini via `AI_PROVIDER` env var.

---

## Repository Layout

```
studyai/
├── frontend/               # Next.js 14 app (TypeScript)
│   ├── src/
│   │   ├── app/            # Pages: /, /chat, /lamla, /practice, /auth, /profile
│   │   ├── components/
│   │   │   ├── chat/       # ChatMessage, ChatHistorySidebar, ConfirmDialog,
│   │   │   │               # StreamingMessage, PDFViewer, DiagramCanvas
│   │   │   ├── layout/     # Sidebar, LayoutShell
│   │   │   └── upload/     # FileUpload
│   │   ├── hooks/          # useChat, useUpload
│   │   ├── lib/            # api.ts, chatStorage.ts, memory.ts, sessions.ts, supabase.ts
│   │   ├── context/        # AuthContext
│   │   └── types/          # Shared TypeScript types
└── backend/
    └── app/
        ├── routers/        # chat.py, lamla.py, practice.py, upload.py, auth.py
        ├── services/       # ai_service.py, lamla_service.py, question_service.py,
        │                   # document_processor.py, vector_store.py, storage_service.py,
        │                   # supabase_auth.py
        ├── config.py       # Settings (pydantic-settings)
        ├── database.py     # SQLAlchemy setup
        └── main.py         # App entry point, CORS, global error handler
```

---

## Commands

### Frontend (`cd frontend`)
```bash
npm install
npm run dev        # localhost:3000
npm run build
npm start
```

### Backend (`cd backend`)
```bash
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt
uvicorn app.main:app            # localhost:8000 (no --reload on OneDrive)
```

No test or lint commands are configured.
**Never chain commands with `&&` in PowerShell — use separate lines.**

---

## Environment Variables

### Frontend — `frontend/.env.local`
```
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=<supabase project url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<supabase anon key>
```

### Backend — `backend/.env`
```
GROQ_API_KEY=<required for all AI>
GROQ_MODEL=llama-3.3-70b-versatile
DATABASE_URL=sqlite:///./studyai.db          # local
# DATABASE_URL=postgresql://...              # production (port 6543)
SUPABASE_URL=<supabase project url>          # required — app won't start without it
SUPABASE_SECRET_KEY=<service role key>       # for Storage uploads
AI_PROVIDER=groq                             # groq | anthropic | gemini
GEMINI_API_KEY=                              # future use
GEMINI_MODEL=gemini-2.5-flash               # future use
APP_ENV=development                          # development | production
FRONTEND_URL=http://localhost:3000           # for CORS
```

---

## Critical Technical Details

### Auth — Supabase ES256 JWKS

- Backend verifies JWTs using **ES256** (asymmetric), NOT HS256
- JWKS fetched from: `{SUPABASE_URL}/auth/v1/.well-known/jwks.json`
- Keys are cached in-memory after first fetch
- Required audience: `"authenticated"`
- User ID: `payload["sub"]` (Supabase UUID)
- Package required: `python-jose[cryptography]` — NOT bare `python-jose`
- Frontend sends `Authorization: Bearer <token>` via `apiFetch()` in `api.ts`
- `apiFetch` retries once on 401 after refreshing session; redirects to `/auth?mode=login` on failure
- Protected backend routes: `Depends(get_current_user)` from `supabase_auth.py`
- `/chat` is public — no auth required

### Auth Pages
| Route | Purpose |
|---|---|
| `/auth` | Sign up / Log in toggle. Post-signup shows email verification card. |
| `/auth/callback` | Supabase email verification redirect — uses `onAuthStateChange` |
| `/auth/forgot` | Sends reset email via `resetPasswordForEmail` |
| `/auth/reset` | Sets new password via `updateUser({ password })` |

### Database

- **Local**: `DATABASE_URL=sqlite:///./studyai.db`
- **Production**: PostgreSQL via Supabase transaction pooler
  - Port: **6543** (not 5432)
  - Host: `aws-1-eu-west-1.pooler.supabase.com` (NOT `aws-0`)
- `database.py` applies `pool_size` only for non-SQLite connections (conditional check)

### AI Pipeline

1. User uploads PDF or PPTX → `document_processor.py` extracts text chunks
2. Chunks stored as JSON in `chroma_db/` via `vector_store.py`
3. File uploaded to Supabase Storage (`slides` bucket) via `storage_service.py`
4. On chat: keyword search retrieves chunks → RAG prompt → Groq API
5. LAMLA and Practice use the same document context with different prompts
6. Temperature: **0.3** for all AI calls
7. Groq client: OpenAI-compatible (`base_url="https://api.groq.com/openai/v1"`)

### AI Endpoints
- `POST /api/chat/message/stream` — SSE streaming (primary)
- `POST /api/chat/message` — non-streaming fallback
- LAMLA and Practice: non-streaming only

### SSE Streaming Format
```
data: {text chunk}\n\n
data: [DONE]\n\n
```

### LaTeX Rendering
- AI must use dollar signs only: `$...$` (inline), `$$...$$` (block)
- `normalize_math()` in backend converts `\[...\]` and `\(...\)` to dollar notation
- Frontend: `remark-math` + `rehype-katex` in ChatMessage (via ReactMarkdown)
- LAMLA/Practice: `katex.renderToString()` directly

### File Upload
- Accepted formats: PDF, PPTX
- PPTX conversion requires LibreOffice (`soffice`)
  - Detection: `shutil.which('soffice')` + Windows fallback path
  - If not found: conversion skipped, AI still works via text extraction
- Files cached locally at `settings.upload_dir` (`uploads/` dev, `/tmp/uploads` prod)
- Local files served first (fast); fallback to Supabase Storage public URL

### API Response Shapes — Critical
```typescript
// Slide pages — ALWAYS .pages.map(), never .map()
const res = await getSlidePages(sessionId)
res.pages.map(p => ...)   // correct
res.map(...)              // wrong — res is { pages: [...] }
```

### Rate Limits (per IP, slowapi)
| Endpoint | Limit |
|---|---|
| POST /api/chat/message | 30/min |
| POST /api/lamla/summarize | 10/min |
| POST /api/practice/generate | 10/min |
| POST /api/upload/slides | 5/min |
| POST /api/auth/signup | 5/min |
| POST /api/auth/login | 10/min |
| POST /api/auth/forgot-password | 5/min |

---

## Frontend Architecture

### Routing → Backend
| Page | Router | Auth |
|---|---|---|
| `/chat` | `routers/chat.py` | No |
| `/lamla` | `routers/lamla.py` | Yes |
| `/practice` | `routers/practice.py` | Yes |
| `/profile` | — (frontend only) | Yes |
| File uploads | `routers/upload.py` | No |

### Chat System (v3)

**Storage** — `src/lib/chatStorage.ts`
- Key: `studyai-chats-v3`, active: `studyai-active-chat-v3`
- `ChatSession` has `messages: StoredMessage[]` and `attachments: Attachment[]`
- `Attachment.type`: `'view'` (PDF viewer + AI) or `'ai'` (AI context only, no viewer)
- One viewable slide per chat; multiple AI-only attachments allowed
- Sorted: pinned first, then `updatedAt` desc
- Auto-titles from filename (if slide) or first user message

**Hook** — `src/hooks/useChat.ts`
- Takes `chatId: string | null`
- Loads messages from storage on chatId change
- Streams via `streamChatMessage` with `chat-scroll` DOM events
- Saves to storage every ~100 chars during streaming
- Exposes `regenerate()` — removes last AI reply and re-sends last user message

**Key components**:
- `ChatHistorySidebar` — search, pin/rename/clear/export/delete via three-dot menu, `ConfirmDialog` for destructive actions
- `ChatMessage` — copy button, regenerate button, timestamp on hover
- `StreamingMessage` — plain text + cursor during stream, ReactMarkdown after
- `ConfirmDialog` — used for ALL destructive actions (delete chat, clear, sign out)

### Styling Rules
- All styles: inline CSS with CSS variables
- `fontFamily: 'Outfit, sans-serif'` everywhere
- No Tailwind in any new code
- 21 themes via `ThemeProvider` — all components must work with every theme
- CSS variables: `--bg`, `--bg-card`, `--bg-sidebar`, `--bg-hover`, `--border`, `--txt`, `--txt2`, `--txt3`, `--accent`, `--accent2`, `--soft`

### Next.js Config — Critical
`next.config.js` must include `transpilePackages` for ESM-only packages:
```js
transpilePackages: ['react-markdown', 'remark-math', 'rehype-katex']
```
Without this, webpack build fails.

### Persistence
- Chat history: `chatStorage.ts` (localStorage, ~5MB limit)
- User memory: `memory.ts` (localStorage)
- Session tracking: `sessions.ts` (localStorage) — lightweight list for sidebar
- LAMLA last result: `studyai-lamla-last`
- Practice last result: `studyai-practice-last`
- Study notes: `studyai-summary`

---

## Windows Development Issues

- **NEVER** run from OneDrive-synced folder — causes file locking hangs
  - Copy to `C:\studyai` or pause OneDrive sync before starting servers
- `uvicorn --reload` triggers OneDrive file scanning → use without `--reload`
  - Or add `venv/` to Windows Defender exclusions
- PowerShell: never use `&&` — run commands on separate lines
- Kill zombie Python processes: `Get-Process python* | Stop-Process -Force`
- LibreOffice: install to default path (`C:\Program Files\LibreOffice`)

---

## Deployment

### Order
1. Push repo to GitHub
2. Create **studyai-backend** on Render (Python, root: `backend`) — set `sync: false` env vars manually
3. Copy backend URL → set `FRONTEND_URL` on Render + `NEXT_PUBLIC_API_URL` in frontend env
4. Create **studyai-frontend** on Vercel (root: `frontend`) — set Supabase env vars
5. Add frontend URL to Supabase → Authentication → URL Configuration (Site URL + redirect URLs)

### Render Notes
- Free tier: ephemeral filesystem — uploads (`/tmp/uploads`) and vector store (`/tmp/chroma_db`) lost on redeploy (expected — Supabase Storage is permanent)
- Free tier sleeps after 15 min idle — cold starts take 30–60s
- Workaround: UptimeRobot pinging backend every 14 min

---

## Files — Do NOT Modify Without Understanding

| File | Why |
|---|---|
| `backend/app/services/ai_service.py` — `SYSTEM_PROMPT` | Production-grade, carefully tuned |
| `backend/app/services/lamla_service.py` — prompts | Produce structured JSON output, fragile |
| `backend/app/services/question_service.py` — prompts | Produce structured JSON output, fragile |
| `backend/app/services/supabase_auth.py` | ES256 JWKS flow, working correctly |
| `frontend/src/lib/chatStorage.ts` | Persistence layer — everything depends on it |
| `frontend/src/components/ThemeProvider.tsx` | 21 themes, touch nothing |
| `frontend/src/components/layout/LayoutShell.tsx` | App shell, touch nothing |
| `frontend/src/lib/memory.ts` | User memory system |
| `frontend/src/lib/sessions.ts` | Session tracking |

---

## Known Limitations / Planned Work

- Groq/LLaMA quality lower than Claude — upgrade when Anthropic credits available
- localStorage has ~5MB limit — no server-side chat persistence
- No real-time sync between browser tabs
- PPTX viewer requires LibreOffice (optional)
- Render free tier has cold starts
- Planned (do NOT implement unless explicitly asked):
  - JSON vector store → pgvector
  - Upgrade user plan management (currently hardcoded to `"free"`)
  - Multi-tab sync via BroadcastChannel
