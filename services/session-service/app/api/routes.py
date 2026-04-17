from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from prisma import Prisma
from typing import List
from uuid import UUID

from app.database import get_db, get_events_db
from app.schemas.session import (
    SessionCreate, SessionUpdate, SessionResponse,
    SessionDocumentAdd, SessionActivityCreate, SessionActivityResponse,
    TeacherSessionCreate, TeacherSessionResponse, StudentEnrollmentCreate, StudentEnrollmentResponse,
    TeacherSessionDocumentAdd, SessionParticipantsResponse
)
from app.services.session_service import SessionService, TeacherSessionService
from app.services.activity_service import ActivityService

router = APIRouter()

# ==================== TEACHER SESSION ENDPOINTS ====================

@router.post("/teacher/sessions", response_model=TeacherSessionResponse, status_code=status.HTTP_201_CREATED)
async def create_teacher_session(
    session_data: TeacherSessionCreate,
    db: Prisma = Depends(get_db)
):
    """Create a new teacher session (batch)"""
    return await TeacherSessionService.create_teacher_session(db, session_data)

@router.get("/teacher/sessions/{session_id}/participants", response_model=SessionParticipantsResponse)
async def get_session_participants(
    session_id: UUID,
    db: Prisma = Depends(get_db)
):
    """Get all participants in a session"""
    return await TeacherSessionService.get_session_participants(db, session_id)

@router.get("/teacher/{teacher_id}/sessions", response_model=List[TeacherSessionResponse])
async def get_teacher_sessions(
    teacher_id: UUID,
    db: Prisma = Depends(get_db)
):
    """Get all sessions created by a teacher"""
    return await TeacherSessionService.get_teacher_sessions(db, teacher_id)

@router.post("/teacher/sessions/documents")
async def add_document_to_teacher_session(
    data: TeacherSessionDocumentAdd,
    db: Prisma = Depends(get_db)
):
    """Add a document to a teacher session"""
    success = await TeacherSessionService.add_document_to_teacher_session(db, data)
    return {"success": success}

@router.get("/teacher/sessions/{session_id}/documents")
async def get_session_documents(
    session_id: UUID,
    db: Prisma = Depends(get_db)
):
    """Get all documents in a session"""
    return await TeacherSessionService.get_session_documents(db, session_id)

@router.get("/teacher/sessions/{session_id}/telemetrics")
async def get_session_telemetrics(
    session_id: UUID,
    db: Prisma = Depends(get_db)
):
    """Get telemetrics for a session"""
    return await TeacherSessionService.get_session_telemetrics(db, session_id)

# ==================== STUDENT ENROLLMENT ENDPOINTS ====================

@router.post("/enroll", response_model=StudentEnrollmentResponse, status_code=status.HTTP_201_CREATED)
async def enroll_student(
    enroll_data: StudentEnrollmentCreate,
    db: Prisma = Depends(get_db)
):
    """Enroll a student in a session using code"""
    return await TeacherSessionService.enroll_student(db, enroll_data)

@router.get("/student/{student_id}/enrollments", response_model=List[TeacherSessionResponse])
async def get_student_enrollments(
    student_id: UUID,
    db: Prisma = Depends(get_db)
):
    """Get all sessions a student is enrolled in"""
    return await TeacherSessionService.get_student_enrollments(db, student_id)

# ==================== SESSION ENDPOINTS ====================

@router.post("/sessions", response_model=SessionResponse, status_code=status.HTTP_201_CREATED)
async def create_session(
    session_data: SessionCreate,
    db: Prisma = Depends(get_db)
):
    """Create a new study session"""
    session = await SessionService.create_session(db, session_data)
    return session

@router.get("/sessions/{session_id}", response_model=SessionResponse)
async def get_session(
    session_id: UUID,
    db: Prisma = Depends(get_db)
):
    """Get session by ID"""
    session = await SessionService.get_session(db, session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )
    return session

@router.get("/users/{user_id}/sessions/active", response_model=SessionResponse)
async def get_active_session(
    user_id: UUID,
    db: Prisma = Depends(get_db)
):
    """Get user's active session"""
    session = await SessionService.get_active_session(db, user_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active session found"
        )
    return session

@router.get("/users/{user_id}/sessions", response_model=List[SessionResponse])
async def get_user_sessions(
    user_id: UUID,
    limit: int = 10,
    db: Prisma = Depends(get_db)
):
    """Get user's recent sessions"""
    sessions = await SessionService.get_user_sessions(db, user_id, limit)
    return sessions

@router.patch("/sessions/{session_id}", response_model=SessionResponse)
async def update_session(
    session_id: UUID,
    updates: SessionUpdate,
    db: Prisma = Depends(get_db)
):
    """Update session details"""
    session = await SessionService.update_session(db, session_id, updates)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )
    return session

@router.post("/sessions/{session_id}/end", response_model=SessionResponse)
async def end_session(
    session_id: UUID,
    focus_score: float = None,
    db: Prisma = Depends(get_db)
):
    """End a study session"""
    session = await SessionService.end_session(db, session_id, focus_score)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )
    return session

@router.post("/sessions/documents")
async def add_document_to_session(
    data: SessionDocumentAdd,
    db: Prisma = Depends(get_db)
):
    """Add a document to a session"""
    success = await SessionService.add_document_to_session(
        db, data.session_id, data.document_id
    )
    return {"success": success}

# ==================== ACTIVITY ENDPOINTS ====================

@router.post("/activities", response_model=SessionActivityResponse, status_code=status.HTTP_201_CREATED)
async def log_activity(
    activity_data: SessionActivityCreate,
    db: AsyncSession = Depends(get_events_db)
):
    """Log a session activity"""
    activity = await ActivityService.log_activity(db, activity_data)
    return activity

@router.get("/sessions/{session_id}/activities", response_model=List[SessionActivityResponse])
async def get_session_activities(
    session_id: UUID,
    limit: int = 50,
    db: AsyncSession = Depends(get_events_db)
):
    """Get activities for a session"""
    activities = await ActivityService.get_session_activities(db, session_id, limit)
    return activities

@router.post("/activities/section-view")
async def log_section_view(
    session_id: UUID,
    user_id: UUID,
    document_id: UUID,
    section_id: UUID,
    previous_section_id: UUID = None,
    db: AsyncSession = Depends(get_events_db)
):
    """
    Log section view - CRITICAL ENDPOINT
    This is called by frontend when user scrolls to new section
    """
    await ActivityService.log_section_view(
        db=db,
        session_id=session_id,
        user_id=user_id,
        document_id=document_id,
        section_id=section_id,
        previous_section_id=previous_section_id
    )
    
    return {
        "success": True,
        "message": "Section view logged",
        "event_published": True
    }
