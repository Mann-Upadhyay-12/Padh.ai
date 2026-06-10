from sqlalchemy import Column, String, Integer, Text, ForeignKey, DateTime
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.sql import func
from pgvector.sqlalchemy import Vector
from app.core.database import Base
import uuid

class DocumentSection(Base):
    __tablename__ = "document_sections"
    
    section_id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    document_id = Column(PGUUID(as_uuid=True), ForeignKey('documents.document_id'), nullable=False)
    section_number = Column(Integer, nullable=False)
    section_title = Column(String(255))
    content_text = Column(Text)
    embedding = Column(Vector(1536))                                  
    parent_section_id = Column(PGUUID(as_uuid=True))
    depth_level = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Document(Base):
    __tablename__ = "documents"
    
    document_id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(PGUUID(as_uuid=True))
    title = Column(String(255))
    file_path = Column(String(255))
    processing_status = Column(String(50))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
