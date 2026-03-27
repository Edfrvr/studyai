from pydantic import BaseModel
from typing import Optional, Any
from enum import Enum


# ── Upload ────────────────────────────────────────────────────────────────────
class UploadResponse(BaseModel):
    session_id: str
    filename: str
    total_pages: int
    total_chunks: int
    message: str


# ── Chat ──────────────────────────────────────────────────────────────────────
class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    session_id: str
    message: str
    history: list[ChatMessage] = []

class ChatResponse(BaseModel):
    answer: str
    sources: list[str] = []


# ── LAMLA ─────────────────────────────────────────────────────────────────────
class LamlaLevel(str, Enum):
    normal = "normal"
    exam   = "exam"
    cram   = "cram"
    eli5   = "eli5"

class LamlaRequest(BaseModel):
    session_id: Optional[str] = None
    topic: Optional[str] = None
    level: LamlaLevel = LamlaLevel.exam

class LamlaResponse(BaseModel):
    level: LamlaLevel
    summary: str
    key_concepts: list[str]
    definitions: list[Any]
    formulas: list[Any]
    possible_exam_questions: list[str]


# ── Practice Questions ────────────────────────────────────────────────────────
class QuestionType(str, Enum):
    mcq        = "mcq"
    short      = "short"
    theory     = "theory"
    conceptual = "conceptual"

class DifficultyLevel(str, Enum):
    basic       = "basic"
    medium      = "medium"
    exam        = "exam"
    challenging = "challenging"

class PracticeRequest(BaseModel):
    session_id: Optional[str] = None
    topic: Optional[str] = None
    question_types: list[QuestionType] = [QuestionType.mcq, QuestionType.short]
    difficulty: DifficultyLevel = DifficultyLevel.exam
    num_questions: int = 10

class MCQOption(BaseModel):
    label: str
    text: str

class Question(BaseModel):
    id: int
    type: QuestionType
    difficulty: DifficultyLevel
    question: str
    options: Optional[list[MCQOption]] = None
    answer: str
    explanation: str

class PracticeResponse(BaseModel):
    total: int
    questions: list[Question]
