export interface UploadResponse {
  session_id: string
  filename: string
  total_pages: number
  total_chunks: number
  message: string
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatResponse {
  answer: string
  sources: string[]
}

export type LamlaLevel = 'normal' | 'exam' | 'cram' | 'eli5'

export interface Definition {
  term: string
  definition: string
}

export interface LamlaResponse {
  level: LamlaLevel
  summary: string
  key_concepts: string[]
  definitions: Definition[]
  formulas: string[]
  possible_exam_questions: string[]
}

export type QuestionType    = 'mcq' | 'short' | 'theory' | 'conceptual'
export type DifficultyLevel = 'basic' | 'medium' | 'exam' | 'challenging'

export interface MCQOption {
  label: string
  text: string
}

export interface Question {
  id: number
  type: QuestionType
  difficulty: DifficultyLevel
  question: string
  options: MCQOption[] | null
  answer: string
  explanation: string
}

export interface PracticeResponse {
  total: number
  questions: Question[]
}

export interface Session {
  session_id: string
  filename: string
  total_pages: number
}
