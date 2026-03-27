# StudyAI

AI-powered study companion for university and secondary school students.

## Features

- **Slide Chat** — Upload PDF/PPTX slides and chat with AI about them
- **LAMLA** — Generate tiered study summaries (Normal, Exam, Cram, ELI5)
- **Practice** — Generate exam-style practice questions (MCQ, Short Answer, Theory, Conceptual)
- **21 Themes** — Customize your study environment
- **AI Memory** — Remembers your name, subjects, and preferences

## Tech Stack

- **Frontend:** Next.js 14, TypeScript, Vercel
- **Backend:** FastAPI, Python, Render
- **Database:** Supabase PostgreSQL
- **Auth:** Supabase Auth (ES256 JWKS)
- **AI:** Groq API (LLaMA 3.3 70B)
- **Storage:** Supabase Storage

## Local Development

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
cp .env.example .env      # fill in your keys
uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm install
cp .env.local.example .env.local  # fill in your keys
npm run dev
```

## Environment Variables

See `backend/.env.example` and `frontend/.env.local.example` for required configuration.

## Deployment

- **Frontend:** Vercel (auto-deploys from GitHub main branch)
- **Backend:** Render (auto-deploys from GitHub main branch)
- **Database/Auth/Storage:** Supabase (managed)

## License

All rights reserved.
