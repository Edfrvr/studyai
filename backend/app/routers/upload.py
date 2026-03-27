import logging
import os
import shutil
import sys
import uuid
import subprocess

from fastapi import APIRouter, UploadFile, File, HTTPException, Request
from fastapi.responses import FileResponse, RedirectResponse

from app.models.schemas import UploadResponse
from app.services.document_processor import process_file
from app.services.vector_store import store_chunks, get_all_pages
from app.services.storage_service import upload_to_supabase, get_public_url
from app.config import get_settings
from ..rate_limit import limiter

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/upload", tags=["upload"])

settings = get_settings()

ORIGINALS = settings.upload_dir
os.makedirs(ORIGINALS, exist_ok=True)


def get_soffice_path() -> str | None:
    path = shutil.which('soffice') or shutil.which('libreoffice')
    if path:
        return path
    if sys.platform == 'win32':
        win_path = r'C:\Program Files\LibreOffice\program\soffice.exe'
        if os.path.exists(win_path):
            return win_path
    return None


def convert_pptx_to_pdf(pptx_path: str) -> None:
    soffice = get_soffice_path()
    if not soffice:
        logger.warning("LibreOffice not found — skipping PPTX→PDF conversion")
        return
    subprocess.run(
        [soffice, '--headless', '--convert-to', 'pdf', '--outdir', ORIGINALS, pptx_path],
        check=True, timeout=120, capture_output=True
    )


@router.post('/slides', response_model=UploadResponse)
@limiter.limit("5/minute")
async def upload_slides(request: Request, file: UploadFile = File(...)):
    if not file.filename.endswith(('.pdf', '.pptx')):
        raise HTTPException(400, 'Only PDF and PPTX files are supported.')

    content = await file.read()
    if len(content) > settings.max_file_size_mb * 1024 * 1024:
        raise HTTPException(400, f'File exceeds {settings.max_file_size_mb}MB limit.')

    session_id = str(uuid.uuid4())
    is_pptx    = file.filename.endswith('.pptx')
    ext        = '.pptx' if is_pptx else '.pdf'
    save_path  = os.path.join(ORIGINALS, f'{session_id}{ext}')

    with open(save_path, 'wb') as f:
        f.write(content)

    if is_pptx:
        convert_pptx_to_pdf(save_path)

    try:
        result = process_file(save_path)
    except Exception as e:
        raise HTTPException(500, f"Processing failed: {str(e)}")

    chunks = result['chunks']
    if not chunks:
        raise HTTPException(422, 'Could not extract text from file.')

    try:
        store_chunks(session_id, chunks)
    except Exception as e:
        raise HTTPException(500, f"Vector storage failed: {str(e)}")

    # Upload to Supabase Storage (non-fatal if it fails)
    try:
        pdf_path = os.path.join(ORIGINALS, f'{session_id}.pdf')
        if os.path.exists(pdf_path):
            upload_to_supabase(pdf_path, f'{session_id}.pdf')
        else:
            upload_to_supabase(save_path, f'{session_id}{ext}')
    except Exception as e:
        logger.warning(f"Supabase Storage upload failed (non-fatal): {e}")

    return UploadResponse(
        session_id=session_id,
        filename=file.filename,
        pages=result['total_pages'],
        total_pages=result['total_pages'],
        total_chunks=result['total_chunks'],
        message='Uploaded successfully.'
    )


@router.get('/file/{session_id}')
async def serve_file(session_id: str):
    # Try local files first (faster during development)
    for ext, mime in [
        ('.pdf',  'application/pdf'),
        ('.pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'),
    ]:
        path = os.path.join(ORIGINALS, f'{session_id}{ext}')
        if os.path.exists(path):
            return FileResponse(path, media_type=mime, headers={
                'Content-Disposition': 'inline',
            })

    # Fall back to Supabase Storage
    try:
        url = get_public_url(f'{session_id}.pdf')
        return RedirectResponse(url=url)
    except Exception:
        pass

    raise HTTPException(404, 'File not found.')


@router.get('/pages/{session_id}')
async def get_slide_pages(session_id: str):
    pages = get_all_pages(session_id)
    if not pages:
        raise HTTPException(404, 'Session not found.')
    return {'pages': pages}
