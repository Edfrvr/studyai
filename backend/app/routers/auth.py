import os
from fastapi import APIRouter, Depends, HTTPException, Response, Request, Cookie
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime, timedelta, timezone

from ..database import get_db
from ..models.user import User
from ..services.auth_service import (
    hash_password, verify_password,
    create_access_token, create_refresh_token, decode_token,
    make_otp, send_verification_email, send_reset_email
)
from ..rate_limit import limiter

router = APIRouter(prefix="/api/auth", tags=["auth"])

is_prod = os.getenv("APP_ENV", "development") == "production"
COOKIE_OPTS = dict(
    httponly=True,
    samesite="none" if is_prod else "lax",
    secure=is_prod
)

# ── Schemas ──────────────────────────────────────────────────

class SignupBody(BaseModel):
    name: str
    email: EmailStr
    password: str

class LoginBody(BaseModel):
    email: EmailStr
    password: str

class ResetRequestBody(BaseModel):
    email: EmailStr

class ResetBody(BaseModel):
    token: str
    password: str

# ── Helpers ──────────────────────────────────────────────────

def set_tokens(response: Response, user_id: str):
    response.set_cookie("access_token",  create_access_token(user_id),  max_age=86400,      **COOKIE_OPTS)
    response.set_cookie("refresh_token", create_refresh_token(user_id), max_age=2592000,     **COOKIE_OPTS)

def get_current_user(request: Request, db: Session = Depends(get_db)) -> User:
    token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(401, "Not authenticated")
    payload = decode_token(token)
    if not payload or not isinstance(payload, dict) or payload.get("type") != "access":
        raise HTTPException(401, "Invalid token")
    user = db.query(User).filter(User.id == payload["sub"]).first()
    if not user:
        raise HTTPException(401, "User not found")
    return user

# ── Routes ───────────────────────────────────────────────────

@router.post("/signup")
@limiter.limit("5/minute")
def signup(request: Request, body: SignupBody, response: Response, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == body.email).first():
        raise HTTPException(400, "Email already registered")
    if len(body.password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters")

    token = make_otp()
    user = User(
        name=body.name,
        email=body.email.lower(),
        password_hash=hash_password(body.password),
        verify_token=token,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    send_verification_email(user.email, user.name, token)
    set_tokens(response, user.id)

    return {"id": user.id, "name": user.name, "email": user.email, "is_verified": user.is_verified, "plan": user.plan}

@router.post("/login")
@limiter.limit("10/minute")
def login(request: Request, body: LoginBody, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email.lower()).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Invalid email or password")

    set_tokens(response, user.id)
    return {"id": user.id, "name": user.name, "email": user.email, "is_verified": user.is_verified, "plan": user.plan}

@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("access_token")
    response.delete_cookie("refresh_token")
    return {"ok": True}

@router.get("/me")
def me(user: User = Depends(get_current_user)):
    return {"id": user.id, "name": user.name, "email": user.email, "is_verified": user.is_verified, "plan": user.plan}

@router.post("/refresh")
def refresh(response: Response, refresh_token: Optional[str] = Cookie(None), db: Session = Depends(get_db)):
    if not refresh_token:
        raise HTTPException(401, "No refresh token")
    payload = decode_token(refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(401, "Invalid refresh token")
    user = db.query(User).filter(User.id == payload["sub"]).first()
    if not user:
        raise HTTPException(401, "User not found")
    set_tokens(response, user.id)
    return {"ok": True}

@router.get("/verify")
def verify_email(token: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.verify_token == token).first()
    if not user:
        raise HTTPException(400, "Invalid or expired verification link")
    user.is_verified = True
    user.verify_token = None
    db.commit()
    return {"ok": True, "message": "Email verified! You can close this tab."}

@router.post("/forgot-password")
@limiter.limit("5/minute")
def forgot_password(request: Request, body: ResetRequestBody, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email.lower()).first()
    if user:
        token = make_otp()
        user.reset_token = token
        user.reset_expires = datetime.now(timezone.utc) + timedelta(hours=1)
        db.commit()
        send_reset_email(user.email, user.name, token)
    # Always return ok to prevent email enumeration
    return {"ok": True, "message": "If that email exists, a reset link has been sent."}

@router.post("/reset-password")
def reset_password(body: ResetBody, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.reset_token == body.token).first()
    if not user or not user.reset_expires or user.reset_expires < datetime.now(timezone.utc):
        raise HTTPException(400, "Invalid or expired reset link")
    if len(body.password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters")
    user.password_hash = hash_password(body.password)
    user.reset_token = None
    user.reset_expires = None
    db.commit()
    return {"ok": True}


from ..services.supabase_auth import get_current_user as get_supabase_user, AuthenticatedUser

class FeedbackBody(BaseModel):
    message: str
    email: str = "anonymous"

@router.post("/feedback")
@limiter.limit("3/minute")
async def submit_feedback(request: Request, body: FeedbackBody):
    import logging
    logger = logging.getLogger("feedback")
    if not body.message.strip():
        raise HTTPException(400, "Feedback message is required")
    logger.info(f"FEEDBACK from {body.email}: {body.message}")
    return {"ok": True}


@router.get("/supabase/me")
async def supabase_me(user: AuthenticatedUser = Depends(get_supabase_user)):
    return {
        "id": user.id,
        "email": user.email,
        "name": user.email.split("@")[0] if user.email else "",
        "plan": "free",
        "is_verified": True,
    }
