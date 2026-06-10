from sqlalchemy import Column, String, Text, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID as PGUUID, JSONB
from sqlalchemy.sql import func
from app.database import Base
import uuid

class LearningSessionKnowledgeUnit(Base):
    __tablename__ = "learning_session_knowledge_units"
    
    sku_id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    learning_session_id = Column(PGUUID(as_uuid=True), ForeignKey('learning_sessions.learning_session_id'), nullable=False)
    source_type = Column(String(30), nullable=False)                                
    source_ref_id = Column(PGUUID(as_uuid=True))                                          
    content_text = Column(Text, nullable=False)
    embedding_json = Column(JSONB)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
