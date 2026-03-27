import logging
from passlib.context import CryptContext
from jose import JWTError, jwt
from datetime import datetime, timedelta
from typing import Optional
import os, secrets, resend

logger = logging.getLogger(__name__)

SECRET_KEY     = os.getenv("JWT_SECRET", "dev-secret-change-in-production")
if os.getenv("APP_ENV", "development") == "production" and SECRET_KEY == "dev-secret-change-in-production":
    raise RuntimeError("JWT_SECRET must be set to a secure value in production")
ALGORITHM      = "HS256"
ACCESS_EXPIRE  = 60 * 24        # 1 day in minutes
REFRESH_EXPIRE = 60 * 24 * 30  # 30 days in minutes

resend.api_key = os.getenv("RESEND_API_KEY", "")
FROM_EMAIL     = os.getenv("FROM_EMAIL", "noreply@studyai.app")
APP_URL        = os.getenv("APP_URL", "http://localhost:3000")

pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

# ── Passwords ────────────────────────────────────────────────

def hash_password(password: str):
    # bcrypt cannot handle passwords longer than 72 bytes
    if len(password.encode("utf-8")) > 72:
        password = password.encode("utf-8")[:72].decode("utf-8", "ignore")
    return pwd_ctx.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_ctx.verify(plain, hashed)

# ── JWT ──────────────────────────────────────────────────────

def create_token(data: dict, expires_minutes: int) -> str:
    payload = data.copy()
    payload["exp"] = datetime.utcnow() + timedelta(minutes=expires_minutes)
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def create_access_token(user_id: str) -> str:
    return create_token({"sub": user_id, "type": "access"}, ACCESS_EXPIRE)

def create_refresh_token(user_id: str) -> str:
    return create_token({"sub": user_id, "type": "refresh"}, REFRESH_EXPIRE)

def decode_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        return None

# ── One-time tokens ──────────────────────────────────────────

def make_otp() -> str:
    return secrets.token_urlsafe(32)

# ── Emails ───────────────────────────────────────────────────

def send_verification_email(to_email: str, name: str, token: str):
    if not resend.api_key:
        logger.info(f"[DEV] Verify link: {APP_URL}/auth/verify?token={token}")
        return
    resend.Emails.send({
        "from": FROM_EMAIL,
        "to": to_email,
        "subject": "Verify your StudyAI account",
        "html": f"""
        <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:2rem;">
          <h2 style="margin-bottom:0.5rem;">Welcome to StudyAI, {name}! 👋</h2>
          <p style="color:#555;">Click below to verify your email and start studying.</p>
          <a href="{APP_URL}/auth/verify?token={token}"
             style="display:inline-block;margin-top:1rem;padding:12px 24px;background:#000;color:#fff;border-radius:6px;text-decoration:none;font-weight:700;">
            Verify Email
          </a>
          <p style="margin-top:2rem;font-size:0.8rem;color:#999;">Link expires in 24 hours.</p>
        </div>
        """
    })

def send_reset_email(to_email: str, name: str, token: str):
    if not resend.api_key:
        logger.info(f"[DEV] Reset link: {APP_URL}/auth/reset?token={token}")
        return
    resend.Emails.send({
        "from": FROM_EMAIL,
        "to": to_email,
        "subject": "Reset your StudyAI password",
        "html": f"""
        <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:2rem;">
          <h2>Reset your password</h2>
          <p style="color:#555;">Hi {name}, click below to set a new password.</p>
          <a href="{APP_URL}/auth/reset?token={token}"
             style="display:inline-block;margin-top:1rem;padding:12px 24px;background:#000;color:#fff;border-radius:6px;text-decoration:none;font-weight:700;">
            Reset Password
          </a>
          <p style="margin-top:2rem;font-size:0.8rem;color:#999;">Link expires in 1 hour.</p>
        </div>
        """
    })
