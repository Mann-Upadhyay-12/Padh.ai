from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from typing import Optional
from uuid import UUID

class ProgressUpdate(BaseModel):
                                                    
    user_id: UUID
    document_id: UUID
    section_id: UUID
    scroll_percentage: float = Field(..., ge=0, le=100, description="Scroll percentage within section (0-100)")
    session_id: Optional[UUID] = None
    
    @field_validator('scroll_percentage')
    def validate_percentage(cls, v):
        if not 0 <= v <= 100:
            raise ValueError('scroll_percentage must be between 0 and 100')
        return v

class ProgressResponse(BaseModel):
    user_id: UUID
    document_id: UUID
    current_section_id: Optional[UUID]
    completion_percentage: float
    last_read_at: datetime
    section_changed: bool = False
    previous_section_id: Optional[UUID] = None
    
    class Config:
        from_attributes = True

class SectionInfo(BaseModel):
    section_id: UUID
    section_number: int
    section_title: Optional[str]
    document_id: UUID
    
class DocumentProgressSummary(BaseModel):
    document_id: UUID
    total_sections: int
    sections_completed: int
    completion_percentage: float
    current_section: Optional[SectionInfo]
    last_read_at: datetime
