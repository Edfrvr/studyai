from sqlalchemy import Column, String, Boolean, DateTime, Integer
from sqlalchemy.sql import func
from ..database import Base
import uuid

class User(Base):
    __tablename__ = "users"

    id            = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    email         = Column(String, unique=True, index=True, nullable=False)
    name          = Column(String, nullable=False)
    password_hash = Column(String, nullable=False)
    is_verified   = Column(Boolean, default=False)
    verify_token  = Column(String, nullable=True)
    reset_token   = Column(String, nullable=True)
    reset_expires = Column(DateTime, nullable=True)
    plan          = Column(String, default="free")
    messages_today = Column(Integer, default=0)
    messages_date  = Column(String, nullable=True)  # YYYY-MM-DD
    created_at    = Column(DateTime(timezone=True), server_default=func.now())
