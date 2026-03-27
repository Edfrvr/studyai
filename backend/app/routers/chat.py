from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from app.models.schemas import ChatRequest, ChatResponse
from app.services.vector_store import query_chunks
from app.services.ai_service import chat_completion, chat_completion_stream, build_rag_prompt, is_casual_message
from ..rate_limit import limiter

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("/message", response_model=ChatResponse)
@limiter.limit("30/minute")
async def chat_message(request: Request, body: ChatRequest):
    history = [
        {"role": msg.role, "content": msg.content}
        for msg in body.history[-10:]
    ]

    if not body.session_id:
        messages = history + [{"role": "user", "content": body.message}]
        answer = chat_completion(messages=messages, max_tokens=1200)
        return ChatResponse(answer=answer, sources=[])

    chunks = query_chunks(body.session_id, body.message, top_k=5)
    casual = is_casual_message(body.message)

    if not chunks or casual:
        messages = history + [{"role": "user", "content": body.message}]
        answer = chat_completion(messages=messages, max_tokens=1200)
        return ChatResponse(answer=answer, sources=[])

    for chunk in chunks:
        chunk["text"] = chunk["text"][:800]

    new_message = build_rag_prompt(chunks, body.message, casual=False)
    messages = history + new_message
    answer = chat_completion(messages=messages, max_tokens=1200)
    sources = sorted(set(f"Slide {c['page']}" for c in chunks))

    return ChatResponse(answer=answer, sources=sources)


@router.post("/message/stream")
@limiter.limit("30/minute")
async def chat_message_stream(request: Request, body: ChatRequest):
    history = [
        {"role": msg.role, "content": msg.content}
        for msg in body.history[-10:]
    ]

    if not body.session_id:
        messages = history + [{"role": "user", "content": body.message}]
    else:
        chunks = query_chunks(body.session_id, body.message, top_k=5)
        casual = is_casual_message(body.message)
        if not chunks or casual:
            messages = history + [{"role": "user", "content": body.message}]
        else:
            for chunk in chunks:
                chunk["text"] = chunk["text"][:800]
            new_message = build_rag_prompt(chunks, body.message, casual=False)
            messages = history + new_message

    def generate():
        for text_chunk in chat_completion_stream(messages=messages, max_tokens=1200):
            yield f"data: {text_chunk}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")
