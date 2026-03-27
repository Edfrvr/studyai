"""
Extracts text from PDF and PowerPoint files, then splits into chunks.
Uses pypdf + pdfplumber (both work on Python 3.14).
"""
from pathlib import Path
from typing import List, Dict

import pdfplumber
from pypdf import PdfReader
from pptx import Presentation

CHUNK_SIZE    = 500
CHUNK_OVERLAP = 80


def extract_text_from_pdf(filepath: str) -> List[Dict]:
    pages = []

    with pdfplumber.open(filepath) as pdf:
        for i, page in enumerate(pdf.pages):
            text = (page.extract_text() or "").strip()

            # Fallback to pypdf if pdfplumber returns nothing
            if not text:
                reader = PdfReader(filepath)
                if i < len(reader.pages):
                    text = (reader.pages[i].extract_text() or "").strip()

            if text:
                pages.append({"page": i + 1, "text": text})

    return pages


def extract_text_from_pptx(filepath: str) -> List[Dict]:
    slides = []
    prs = Presentation(filepath)

    for i, slide in enumerate(prs.slides):
        texts = []
        for shape in slide.shapes:
            if shape.has_text_frame:
                for para in shape.text_frame.paragraphs:
                    line = " ".join(run.text for run in para.runs).strip()
                    if line:
                        texts.append(line)
        if texts:
            slides.append({"page": i + 1, "text": "\n".join(texts)})

    return slides


def extract_text(filepath: str) -> List[Dict]:
    ext = Path(filepath).suffix.lower()
    if ext == ".pdf":
        return extract_text_from_pdf(filepath)
    elif ext in (".pptx", ".ppt"):
        return extract_text_from_pptx(filepath)
    else:
        raise ValueError(f"Unsupported file type: {ext}")


def split_into_chunks(pages: List[Dict]) -> List[Dict]:
    chunks = []
    chunk_id = 0

    for page_data in pages:
        text = page_data["text"]
        page_num = page_data["page"]
        start = 0

        while start < len(text):
            end = start + CHUNK_SIZE
            chunk_text = text[start:end].strip()
            if chunk_text:
                chunks.append({
                    "chunk_id": str(chunk_id),
                    "page": page_num,
                    "text": chunk_text,
                })
                chunk_id += 1
            start += CHUNK_SIZE - CHUNK_OVERLAP

    return chunks


def process_file(filepath: str) -> Dict:
    pages  = extract_text(filepath)
    chunks = split_into_chunks(pages)
    return {
        "pages":        pages,
        "chunks":       chunks,
        "total_pages":  len(pages),
        "total_chunks": len(chunks),
    }
