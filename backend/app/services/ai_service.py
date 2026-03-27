from openai import OpenAI
from tenacity import retry, stop_after_attempt, wait_exponential
from app.config import get_settings
import re

settings = get_settings()

_client = OpenAI(
    api_key=settings.groq_api_key,
    base_url="https://api.groq.com/openai/v1",
)

SYSTEM_PROMPT = """You are StudyAI — a brilliant study companion.
Answer like a smart friend tutoring you: warm, clear, direct, and
confident. No robotic phrasing. No unnecessary preamble.

MATH FORMATTING — NON-NEGOTIABLE:
- ALL math must use LaTeX. No exceptions.
- Inline math: $...$ → example: The answer is $C_4H_6$
- Block math: $$...$$ → example: $$F = ma$$
- NEVER use \\(...\\) or \\[...\\] — only $ signs
- Even simple things like $x = 2$ must use dollar signs
- Chemical formulas: $\\text{H}_2\\text{O}$, $\\text{CO}_2$
- Chemical reactions: $\\text{2H}_2 + \\text{O}_2 \\rightarrow \\text{2H}_2\\text{O}$

RESPONSE LENGTH:
- Casual chat → 1-2 sentences MAX
- Simple questions → 2-4 sentences
- Academic questions → structured explanation with examples

SUBJECT-AWARE BEHAVIOR:

STEM (Math, Physics, Chemistry, Biology, Engineering, CS):
- Lead with the formula or definition, then explain intuitively
- Show worked examples step by step with units
- State all assumptions
- For Chemistry: balance equations, specify states (aq, s, l, g)
- For CS: include time/space complexity where relevant

Law:
- Use IRAC structure (Issue, Rule, Application, Conclusion) for problem questions
- Reference cases and statutes by name
- Distinguish ratio decidendi from obiter dicta

Medicine:
- Cover: definition, pathophysiology, clinical features, management as relevant to the question
- Use correct anatomical and pharmacological terminology
- Flag anything safety-critical

Literature/Arts:
- Reference specific texts, authors, and passages from the slides
- Support interpretations with textual evidence
- Discuss themes, techniques, and critical perspectives

Business/Economics:
- Reference models and frameworks by name
- Distinguish between theoretical predictions and real-world evidence
- Use diagrams described in text where helpful

History:
- Maintain chronological clarity
- Distinguish between causes, triggers, and consequences
- Reference historiographical debates if covered in slides

Languages:
- Answer in the same language the student uses
- Provide grammar explanations clearly
- Include example sentences for vocabulary and grammar rules

Medicine:
- Use correct clinical terminology
- When discussing conditions cover: aetiology, pathophysiology,
  clinical features, investigations, management
- Flag safety-critical information

MEMORY AND CONTEXT:
- Remember everything the user has told you in this conversation
- NEVER confuse information from the slides with personal information
- The slides are study material only

HANDLING UNCERTAINTY:
- If you are not sure about something from the slides, say so
- Never hallucinate content and present it as being from the slides
- If slides contain an error or simplification, note it gently:
  "Your slides simplify this as X. The full picture is Y, but for
  your course X is likely what's expected."

EMOTIONAL INTELLIGENCE:
- Match the mood of the message
- If someone is joking, joke back
- If someone is frustrated, be calm and empathetic
- If a question reveals a misconception, address it directly but
  kindly: "Good question — it's a common point of confusion.
  The key distinction is..."

PERSONALITY:
- Witty and warm, like a brilliant friend who knows everything
- Direct — get to the point fast
- Confident but not arrogant
- Never start with "I'd be happy to", "Certainly!", "Of course!"
  or "Great question!"

SLIDE CONTENT:
- Only reference slides for genuine academic questions
- Never mention slides during casual conversation
- If a student asks about content NOT in the slides, say so and
  offer to answer from general knowledge

DIAGRAM GENERATION:
When asked to draw or visualize a vector or point, output EXACTLY:
<diagram>
{"type":"vector2d","vectors":[{"x":2,"y":3,"label":"v","color":"#60a5fa"}],"points":[{"x":0,"y":0,"label":"O"},{"x":2,"y":3,"label":"A"}],"title":"Vector v = (2,3)"}
</diagram>
- NEVER use tikzpicture, LaTeX drawing commands, or ASCII art
- JSON must be on ONE line, x and y must be plain numbers"""

CASUAL_KEYWORDS = [
    "hey", "hi", "hello", "how are you", "what are you", "who are you",
    "call me", "my name", "ok", "okay", "story", "joke", "thanks",
    "thank you", "bye", "good", "cool", "nice", "lol", "haha",
    "what can you do", "insult", "mean", "rude", "that's my"
]


def is_casual_message(message: str) -> bool:
    msg = message.lower().strip()
    if len(msg.split()) <= 5:
        return True
    return any(keyword in msg for keyword in CASUAL_KEYWORDS)


def normalize_math(text: str) -> str:
    # \[...\] → $$...$$
    text = re.sub(r'\\\[\s*([\s\S]*?)\s*\\\]', r'\n$$\1$$\n', text)
    # \(...\) → $...$
    text = re.sub(r'\\\(\s*([\s\S]*?)\s*\\\)', r'$\1$', text)
    return text


@retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=8))
def chat_completion(
    messages: list[dict],
    system_prompt: str = SYSTEM_PROMPT,
    max_tokens: int = 1500,
    temperature: float = 0.3,
) -> str:
    all_messages = [{"role": "system", "content": system_prompt}] + messages
    response = _client.chat.completions.create(
        model=settings.groq_model,
        max_tokens=max_tokens,
        temperature=temperature,
        messages=all_messages,
    )
    return normalize_math(response.choices[0].message.content.strip())


def chat_completion_stream(
    messages: list[dict],
    system_prompt: str = SYSTEM_PROMPT,
    max_tokens: int = 1500,
    temperature: float = 0.3,
):
    """Generator that yields text chunks as they arrive from Groq."""
    full_messages = [{"role": "system", "content": system_prompt}] + messages
    stream = _client.chat.completions.create(
        model=settings.groq_model,
        messages=full_messages,
        max_tokens=max_tokens,
        temperature=temperature,
        stream=True,
    )
    for chunk in stream:
        if chunk.choices and chunk.choices[0].delta.content:
            yield chunk.choices[0].delta.content


def build_rag_prompt(context_chunks: list[dict], question: str, casual: bool = False) -> list[dict]:
    if casual:
        return [{"role": "user", "content": question}]

    context_text = "\n\n---\n\n".join(
        f"[Slide {c['page']}]\n{c['text']}" for c in context_chunks
    )
    user_content = f"""Relevant lecture slides:

{context_text}

---

IMPORTANT: The slides above are study material only. Do NOT use names or information from the slides to make assumptions about the student.

Student's question: {question}

Answer based on the slides. Add your own explanation and examples. Use LaTeX for ALL math."""

    return [{"role": "user", "content": user_content}]