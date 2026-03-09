from sqlalchemy import Column, String, Integer, DateTime, Boolean, Numeric, UUID, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.dialects.postgresql import UUID as PGUUID, JSONB
from app.database import Base
import uuid

class TeacherSession(Base):
    __tablename__ = "teacher_sessions"
    
    session_id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    teacher_id = Column(PGUUID(as_uuid=True), nullable=False)
    college_id = Column(PGUUID(as_uuid=True), nullable=False)
    subject_id = Column(PGUUID(as_uuid=True), nullable=True)
    grade_id = Column(PGUUID(as_uuid=True), nullable=True)
    title = Column(String(255), nullable=False)
    description = Column(String, nullable=True)
    session_code = Column(String(20), nullable=False, unique=True)
    session_type = Column(String(30), default="progressive", nullable=False)
    status = Column(String(20), default="draft", nullable=False)
    starts_at = Column(DateTime(timezone=True))
    ends_at = Column(DateTime(timezone=True))
    max_students = Column(Integer)
    is_public = Column(Boolean, default=False)
    allow_self_enroll = Column(Boolean, default=True)
    preferences = Column(JSONB, default={})
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

class StudentEnrollment(Base):
    __tablename__ = "student_enrollments"
    
    enrollment_id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    student_id = Column(PGUUID(as_uuid=True), nullable=False)
    teacher_session_id = Column(PGUUID(as_uuid=True), ForeignKey('teacher_sessions.session_id'), nullable=False)
    enrolled_at = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(String(20), default="active", nullable=False)
    completion_pct = Column(Numeric(5, 2), default=0.0)
    last_active_at = Column(DateTime(timezone=True))

class TeacherSessionDocument(Base):
    __tablename__ = "teacher_session_documents"
    
    teacher_session_id = Column(PGUUID(as_uuid=True), ForeignKey('teacher_sessions.session_id'), primary_key=True)
    document_id = Column(PGUUID(as_uuid=True), primary_key=True)
    display_order = Column(Integer, default=0, nullable=False)
    is_mandatory = Column(Boolean, default=True)
    unlock_after_pct = Column(Numeric(5, 2), default=0.0)
    added_at = Column(DateTime(timezone=True), server_default=func.now())

class StudySession(Base):
    __tablename__ = "study_sessions"
    
    session_id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(PGUUID(as_uuid=True), nullable=True)
    teacher_session_id = Column(PGUUID(as_uuid=True), ForeignKey('teacher_sessions.session_id'), nullable=True)
    start_time = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    end_time = Column(DateTime(timezone=True))
    duration_minutes = Column(Integer)
    session_type = Column(String(50))
    is_public = Column(Boolean, default=False)
    is_system_generated = Column(Boolean, default=False)
    focus_score = Column(Numeric(3, 2))
    notes_created_count = Column(Integer, default=0)
    questions_asked_count = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class SessionDocument(Base):
    __tablename__ = "session_documents"
    
    session_id = Column(PGUUID(as_uuid=True), ForeignKey('study_sessions.session_id'), primary_key=True)
    document_id = Column(PGUUID(as_uuid=True), ForeignKey('documents.document_id'), primary_key=True)
    added_at = Column(DateTime(timezone=True), server_default=func.now())
