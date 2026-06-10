from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List
from uuid import UUID

class SessionCreate(BaseModel):
    user_id: UUID
    course_cohort_id: Optional[UUID] = None
    learning_session_type: Optional[str] = "study"
    is_public: bool = False

class SessionUpdate(BaseModel):
    end_time: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    focus_score: Optional[float] = None
    notes_created_count: Optional[int] = None
    questions_asked_count: Optional[int] = None

class SessionResponse(BaseModel):
    learning_session_id: UUID
    user_id: Optional[UUID]
    course_cohort_id: Optional[UUID]
    start_time: datetime
    end_time: Optional[datetime]
    duration_minutes: Optional[int]
    learning_session_type: Optional[str]
    is_public: bool
    focus_score: Optional[float]
    notes_created_count: int
    questions_asked_count: int
    created_at: datetime
    
    class Config:
        from_attributes = True

class SessionDocumentAdd(BaseModel):
    learning_session_id: UUID
    document_id: UUID

class SessionActivityCreate(BaseModel):
    learning_session_id: UUID
    user_id: UUID
    activity_type: str
    details: Optional[dict] = None

class SessionActivityResponse(BaseModel):
    activity_id: UUID
    learning_session_id: UUID
    user_id: UUID
    activity_type: str
    timestamp: datetime
    details: Optional[dict]
    
    class Config:
        from_attributes = True

                                                                         

class CourseCohortBase(BaseModel):
    title: str
    description: Optional[str] = None
    subject_id: Optional[UUID] = None
    grade_id: Optional[UUID] = None
    course_cohort_type: str = "progressive"
    max_students: Optional[int] = None
    is_public: bool = False
    visibility: str = "private"
    allow_self_enroll: bool = True

class CourseCohortCreate(CourseCohortBase):
    teacher_id: UUID
    college_id: UUID

class Participant(BaseModel):
    user_id: UUID
    first_name: str
    last_name: str
    email: str
    role: str
    profile_picture_url: Optional[str] = None

class SessionParticipantsResponse(BaseModel):
    course_cohort_id: UUID
    participants: List[Participant]

class CourseCohortResponse(CourseCohortBase):
    course_cohort_id: UUID
    teacher_id: UUID
    college_id: UUID
    course_cohort_code: str
    status: str
    created_at: datetime
    updated_at: datetime
    student_count: Optional[int] = 0
    document_count: Optional[int] = 0
    
    class Config:
        from_attributes = True

class StudentEnrollmentCreate(BaseModel):
    student_id: UUID
    course_cohort_code: str

class StudentEnrollmentResponse(BaseModel):
    enrollment_id: UUID
    student_id: UUID
    course_cohort_id: UUID
    enrolled_at: datetime
    status: str
    completion_pct: float
    
    class Config:
        from_attributes = True

class CourseCohortDocumentAdd(BaseModel):
    course_cohort_id: UUID
    document_id: UUID
    display_order: int = 0
    is_mandatory: bool = True
