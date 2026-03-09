import uuid
from sqlalchemy import (
    Column,
    String,
    Boolean,
    DateTime,
    Date,
    JSON,
    Integer,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()


class User(Base):
    __tablename__ = "users"

    user_id = Column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    phone_number = Column(String(20))
    date_of_birth = Column(Date)
    profile_picture_url = Column(String(512))
    bio = Column(String)
    subscription_tier = Column(
        String(50), default="free", nullable=False
    )
    subscription_expires_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), nullable=False)
    updated_at = Column(DateTime(timezone=True), nullable=False)
    last_login_at = Column(DateTime(timezone=True))
    account_status = Column(
        String(20), default="active", nullable=False
    )
    deleted_at = Column(DateTime(timezone=True))
    onboarding_completed = Column(Boolean, default=False)
    onboarding_step = Column(String(50))
    preferences = Column(JSON, default={})
    timezone = Column(String(50), default="UTC")
    language_preference = Column(String(10), default="en")
    role = Column(String(20), default="student", nullable=False)
    monthly_ai_queries = Column(Integer, default=0)
    last_query_reset = Column(DateTime(timezone=True))
    email_verified = Column(Boolean, default=False)
    email_verification_token = Column(String(255))
    email_verification_expires = Column(DateTime(timezone=True))
    password_reset_token = Column(String(255))
    password_reset_expires = Column(DateTime(timezone=True))
