from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from typing import Optional, List
from uuid import UUID

class DocumentUpload(BaseModel):
    user_id: UUID
    title: Optional[str] = None
    subject_id: Optional[UUID] = None
    grade_id: Optional[UUID] = None
    is_public: bool = False
    language: str = "en"

class DocumentCreate(BaseModel):
    user_id: UUID
    title: str
    source_type: str                           
    source_url: Optional[str] = None
    file_path: Optional[str] = None
    file_size_bytes: Optional[int] = None
    file_hash: Optional[str] = None
    subject_id: Optional[UUID] = None
    grade_id: Optional[UUID] = None
    language: str = "en"
    is_public: bool = False
    course_cohort_id: Optional[UUID] = None

class DocumentResponse(BaseModel):
    document_id: UUID
    user_id: Optional[UUID]
    title: str
    source_type: str
    source_url: Optional[str]
    file_path: Optional[str]
    file_size_bytes: Optional[int]
    subject_id: Optional[UUID]
    grade_id: Optional[UUID]
    language: str
    processing_status: str
    is_public: bool
    quality_score: Optional[float]
    view_count: int
    bookmark_count: int
    estimated_read_time_minutes: Optional[int]
    created_at: datetime
    
    class Config:
        from_attributes = True

class DocumentSectionResponse(BaseModel):
    section_id: UUID
    document_id: UUID
    section_number: int
    section_title: Optional[str]
    content_text: Optional[str]
    parent_section_id: Optional[UUID]
    depth_level: int
    page_number: Optional[int] = None
    y_position: Optional[float] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

class StructuredLine(BaseModel):
    text: str
    size: float
    is_bold: bool
    page: int
    top: float

class DocumentWithSections(DocumentResponse):
    sections: List[DocumentSectionResponse] = []

class ProcessingStatus(BaseModel):
    document_id: UUID
    status: str
    progress: int         
    message: str
    sections_extracted: int = 0
    estimated_time_remaining: Optional[int] = None

class DocumentStats(BaseModel):
    total_documents: int
    processing: int
    ready: int
    failed: int
    total_size_mb: float

class ChatRequest(BaseModel):
    message: str
    document_id: UUID
    learning_session_id: Optional[UUID] = None

class ChatResponse(BaseModel):
    response: str
    document_id: UUID
    learning_session_id: Optional[UUID] = None