import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler

from .database import engine, Base
from .routers import upload, chat, lamla, practice
from .routers.auth import router as auth_router
from .config import get_settings
from .rate_limit import limiter

# Import all models so Base knows about them before create_all
from .models import user  # noqa

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("app")

settings = get_settings()

app = FastAPI(title="StudyAI API")

# Rate limiter
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Create tables on startup
Base.metadata.create_all(bind=engine)

# CORS — production-aware
origins = [settings.frontend_url]
if settings.app_env == "development":
    origins.extend([
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ])

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Range", "Accept-Ranges", "Content-Length", "Content-Encoding"],
)

app.include_router(auth_router)
app.include_router(upload.router)
app.include_router(chat.router)
app.include_router(lamla.router)
app.include_router(practice.router)


@app.get("/")
def root():
    return {"status": "ok", "app": "StudyAI"}


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error on {request.url}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )
