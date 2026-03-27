from fastapi import APIRouter, HTTPException, Depends, Request
from app.models.schemas import LamlaRequest, LamlaResponse
from app.services.vector_store import get_all_text
from app.services.lamla_service import generate_lamla_summary
from app.services.ai_service import chat_completion
from ..services.supabase_auth import get_current_user, AuthenticatedUser
from ..rate_limit import limiter

router = APIRouter(prefix="/api/lamla", tags=["lamla"])


@router.post("/summarize", response_model=LamlaResponse)
@limiter.limit("10/minute")
async def lamla_summarize(request: Request, body: LamlaRequest, user: AuthenticatedUser = Depends(get_current_user)):
    if not body.session_id and not body.topic:
        raise HTTPException(400, "Provide a session_id or a topic.")

    if body.session_id:
        content = get_all_text(body.session_id)
        if not content.strip():
            raise HTTPException(404, "No slide content found for this session.")
    else:
        content = chat_completion(
            messages=[{"role": "user", "content": (
                f"Write comprehensive university study notes about: {body.topic}. "
                f"Include definitions, key concepts, formulas, and exam points."
            )}],
            max_tokens=1500,
        )

    data = generate_lamla_summary(content, body.level)

    formulas = []
    for f in data.get("formulas", []):
        if isinstance(f, dict):
            formulas.append(f.get("formula", str(f)))
        else:
            formulas.append(f)

    try:
        result = LamlaResponse(
            level                   = body.level,
            summary                 = data.get("summary", ""),
            key_concepts            = data.get("key_concepts", []),
            definitions             = data.get("definitions", []),
            formulas                = formulas,
            possible_exam_questions = data.get("possible_exam_questions", []),
        )
        return result
    except Exception as e:
        raise
