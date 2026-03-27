from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # --- AI ---
    ai_provider: str = "groq"
    groq_api_key: str
    groq_model: str = "llama-3.3-70b-versatile"
    anthropic_api_key: str = ""
    anthropic_model: str = "claude-sonnet-4-20250514"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"

    # --- App ---
    app_env: str = "development"
    app_url: str = "http://localhost:3000"
    frontend_url: str = "http://localhost:3000"

    # --- Auth ---
    jwt_secret: str

    # --- Database ---
    database_url: str = "sqlite:///./studyai.db"

    # --- Supabase ---
    supabase_url: str = ""
    supabase_publishable_key: str = ""
    supabase_secret_key: str = ""
    supabase_jwt_secret: str = ""

    # --- Email ---
    resend_api_key: str | None = None
    from_email: str | None = None

    # --- CORS ---
    allowed_origins: str = "http://localhost:3000"

    # --- Upload ---
    upload_dir: str = "uploads"
    max_file_size_mb: int = 20
    chroma_dir: str = "chroma_db"

    class Config:
        env_file = ".env"
        extra = "ignore"

    @property
    def allowed_origins_list(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",")]

    @property
    def max_file_size_bytes(self) -> int:
        return self.max_file_size_mb * 1024 * 1024


@lru_cache()
def get_settings() -> Settings:
    return Settings()