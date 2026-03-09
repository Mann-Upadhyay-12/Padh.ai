from sqlalchemy import Column, DateTime, Numeric, ForeignKey
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.sql import func
from app.database import Base

class ReadingProgress(Base):
    __tablename__ = "reading_progress"
    
    user_id = Column(PGUUID(as_uuid=True), ForeignKey('users.user_id'), primary_key=True)
    document_id = Column(PGUUID(as_uuid=True), ForeignKey('documents.document_id'), primary_key=True)
    current_section_id = Column(PGUUID(as_uuid=True), ForeignKey('document_sections.section_id'))
    completion_percentage = Column(Numeric(5, 2), default=0.0)
    last_read_at = Column(DateTime(timezone=True), server_default=func.now())
