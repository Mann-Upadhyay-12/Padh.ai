from sqlalchemy import Column, String, Integer, BigInteger, DateTime, Boolean, Numeric, Text, ForeignKey
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.sql import func
from app.database import Base
import uuid

class Document(Base):
    __tablename__ = "documents"
    
    document_id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(PGUUID(as_uuid=True), ForeignKey('users.user_id'))
    created_by_user_id = Column(PGUUID(as_uuid=True), ForeignKey('users.user_id'))
    title = Column(String(255), nullable=False)
    source_type = Column(String(50), nullable=False)                           
    source_url = Column(String(512))
    file_path = Column(String(512))
    file_size_bytes = Column(BigInteger)
    file_hash = Column(String(64))                                  
    subject_id = Column(PGUUID(as_uuid=True), ForeignKey('subjects.subject_id'))
    grade_id = Column(PGUUID(as_uuid=True), ForeignKey('grade_levels.grade_id'))
    language = Column(String(20), default='en')
    processing_status = Column(String(20), default='pending')                                      
    is_public = Column(Boolean, default=False)
    quality_score = Column(Numeric(3, 2))
    view_count = Column(Integer, default=0)
    bookmark_count = Column(Integer, default=0)
    download_count = Column(Integer, default=0)
    estimated_read_time_minutes = Column(Integer)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    deleted_at = Column(DateTime(timezone=True))

class DocumentSection(Base):
    __tablename__ = "document_sections"
    
    section_id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    document_id = Column(PGUUID(as_uuid=True), ForeignKey('documents.document_id'), nullable=False)
    section_number = Column(Integer, nullable=False)
    section_title = Column(String(255))
    content_text = Column(Text)
    parent_section_id = Column(PGUUID(as_uuid=True), ForeignKey('document_sections.section_id'))
    depth_level = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())