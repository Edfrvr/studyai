import os
import json
from typing import List, Dict
from app.config import get_settings

settings = get_settings()


def _session_path(session_id: str) -> str:
    os.makedirs(settings.chroma_dir, exist_ok=True)
    return os.path.join(settings.chroma_dir, f"{session_id}.json")


def store_chunks(session_id: str, chunks: List[Dict]) -> None:
    with open(_session_path(session_id), "w", encoding="utf-8") as f:
        json.dump(chunks, f, ensure_ascii=False, indent=2)


def query_chunks(session_id: str, query: str, top_k: int = 5) -> List[Dict]:
    path = _session_path(session_id)
    if not os.path.exists(path):
        return []
    with open(path, "r", encoding="utf-8") as f:
        chunks = json.load(f)
    query_words = set(query.lower().split())
    scored = []
    for chunk in chunks:
        score = sum(1 for word in query_words if word in chunk["text"].lower())
        scored.append((score, chunk))
    scored.sort(key=lambda x: x[0], reverse=True)
    return [{"text": c["text"], "page": c["page"], "distance": 0.0} for s, c in scored[:top_k]]


def get_all_text(session_id: str) -> str:
    path = _session_path(session_id)
    if not os.path.exists(path):
        return ""
    with open(path, "r", encoding="utf-8") as f:
        chunks = json.load(f)
    chunks_sorted = sorted(chunks, key=lambda c: c.get("page", 0))
    return "\n\n".join(c["text"] for c in chunks_sorted)


def delete_session(session_id: str) -> None:
    path = _session_path(session_id)
    if os.path.exists(path):
        os.remove(path)

def get_all_pages(session_id: str) -> list[dict]:
    path = _session_path(session_id)
    if not os.path.exists(path):
        return []
    with open(path, "r", encoding="utf-8") as f:
        chunks = json.load(f)
    pages: dict[int, str] = {}
    for chunk in chunks:
        page = chunk.get("page", 1)
        if page not in pages:
            pages[page] = ""
        pages[page] += chunk["text"] + "\n\n"
    return [{"page": p, "text": pages[p].strip()} for p in sorted(pages.keys())]      