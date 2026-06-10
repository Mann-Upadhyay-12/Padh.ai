from sqlalchemy import Column, String, DateTime, JSON, UUID as SQLUUID
from sqlalchemy.dialects.postgresql import UUID as PGUUID, JSONB
from sqlalchemy.sql import func
from app.database import Base
import uuid

class LearningSessionActivityLog(Base):
    __tablename__ = "learning_session_activity_logs"
    
    activity_id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    learning_session_id = Column(PGUUID(as_uuid=True), nullable=False)
    user_id = Column(PGUUID(as_uuid=True), nullable=False)
    activity_type = Column(String(50), nullable=False)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    details = Column(JSONB)
