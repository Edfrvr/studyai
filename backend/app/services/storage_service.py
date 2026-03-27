import httpx
from ..config import get_settings


def upload_to_supabase(file_path: str, storage_path: str) -> str:
    """Upload a file to Supabase Storage. Returns the public URL."""
    settings = get_settings()
    bucket = "slides"
    url = f"{settings.supabase_url}/storage/v1/object/{bucket}/{storage_path}"

    if file_path.endswith('.pdf'):
        content_type = 'application/pdf'
    elif file_path.endswith('.pptx'):
        content_type = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    else:
        content_type = 'application/octet-stream'

    with open(file_path, 'rb') as f:
        file_data = f.read()

    headers = {
        'Authorization': f'Bearer {settings.supabase_secret_key}',
        'Content-Type': content_type,
        'x-upsert': 'true',
    }

    response = httpx.post(url, content=file_data, headers=headers, timeout=60)
    response.raise_for_status()

    return f"{settings.supabase_url}/storage/v1/object/public/{bucket}/{storage_path}"


def delete_from_supabase(storage_path: str) -> None:
    """Delete a file from Supabase Storage."""
    settings = get_settings()
    bucket = "slides"
    url = f"{settings.supabase_url}/storage/v1/object/{bucket}/{storage_path}"
    headers = {'Authorization': f'Bearer {settings.supabase_secret_key}'}
    httpx.delete(url, headers=headers, timeout=30)


def get_public_url(storage_path: str) -> str:
    """Get the public URL for a file in Supabase Storage."""
    settings = get_settings()
    return f"{settings.supabase_url}/storage/v1/object/public/slides/{storage_path}"
