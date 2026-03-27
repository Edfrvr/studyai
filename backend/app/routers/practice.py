from fastapi import APIRouter, HTTPException, Depends, Request
from app.models.schemas import PracticeRequest, PracticeResponse, Question
from app.services.vector_store import get_all_text
from app.services.question_service import generate_questions
from app.services.ai_service import chat_completion
from ..services.supabase_auth import get_current_user, AuthenticatedUser
from ..rate_limit import limiter

router = APIRouter(prefix="/api/practice", tags=["practice"])


@router.post("/generate", response_model=PracticeResponse)
@limiter.limit("10/minute")
async def generate_practice_questions(request: Request, body: PracticeRequest, user: AuthenticatedUser = Depends(get_current_user)):
    if not body.session_id and not body.topic:
        raise HTTPException(400, "Provide a session_id or a topic.")

    if not (1 <= body.num_questions <= 30):
        raise HTTPException(400, "num_questions must be between 1 and 30.")

    if body.session_id:
        content = get_all_text(body.session_id)
        if not content.strip():
            raise HTTPException(404, "No slide content found for this session.")
    else:
        content = chat_completion(
            messages=[{"role": "user", "content": (
                f"Write detailed university study notes on: {body.topic}. "
                f"Include all major concepts, definitions, and examples."
            )}],
            max_tokens=1500,
        )

    raw_questions = generate_questions(
        content        = content,
        question_types = body.question_types,
        difficulty     = body.difficulty,
        num_questions  = body.num_questions,
    )
    for q in raw_questions:
        opts = q.get("options")
        if opts:
            normalized = []
            for idx, o in enumerate(opts):
                if isinstance(o, dict):
                    normalized.append(o)
                elif isinstance(o, str) and len(o) >= 2 and o[1] in '.)':
                    normalized.append({"label": o[0], "text": o[2:].strip()})
                else:
                    normalized.append({"label": chr(65 + idx), "text": str(o)})
            q["options"] = normalized
    questions = []
    for q in raw_questions:
        try:
            questions.append(Question(**q))
        except Exception:
            pass
    return PracticeResponse(total=len(questions), questions=questions)
