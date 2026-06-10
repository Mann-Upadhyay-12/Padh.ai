from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from prisma import Prisma
from typing import List
from uuid import UUID

from app.database import get_db, get_events_db
from app.schemas.session import (
    SessionCreate, SessionUpdate, SessionResponse,
    SessionDocumentAdd, SessionActivityCreate, SessionActivityResponse,
    CourseCohortCreate, CourseCohortResponse, StudentEnrollmentCreate, StudentEnrollmentResponse,
    CourseCohortDocumentAdd, SessionParticipantsResponse
)
from app.services.session_service import LearningSessionService, CourseCohortService
from app.services.activity_service import ActivityService

router = APIRouter()

                                                                   

@router.post("/course_cohorts", response_model=CourseCohortResponse, status_code=status.HTTP_201_CREATED)
async def create_course_cohort(
    session_data: CourseCohortCreate,
    db: Prisma = Depends(get_db)
):
                                            
    return await CourseCohortService.create_course_cohort(db, session_data)

@router.get("/course_cohorts/{course_cohort_id}/participants", response_model=SessionParticipantsResponse)
async def get_cohort_participants(
    course_cohort_id: UUID,
    db: Prisma = Depends(get_db)
):
                                                 
    return await CourseCohortService.get_cohort_participants(db, course_cohort_id)

@router.get("/teacher/{teacher_id}/course_cohorts", response_model=List[CourseCohortResponse])
async def get_teacher_course_cohorts(
    teacher_id: UUID,
    db: Prisma = Depends(get_db)
):
                                                     
    return await CourseCohortService.get_course_cohorts(db, teacher_id)

@router.post("/course_cohorts/documents")
async def add_document_to_course_cohort(
    data: CourseCohortDocumentAdd,
    db: Prisma = Depends(get_db)
):
                                                   
    success = await CourseCohortService.add_document_to_course_cohort(db, data)
    return {"success": success}

@router.get("/course_cohorts/{course_cohort_id}/documents")
async def get_cohort_documents(
    course_cohort_id: UUID,
    db: Prisma = Depends(get_db)
):
                                              
    return await CourseCohortService.get_cohort_documents(db, course_cohort_id)

@router.get("/course_cohorts/{course_cohort_id}/telemetrics")
async def get_cohort_telemetrics(
    course_cohort_id: UUID,
    db: Prisma = Depends(get_db)
):
                                             
    return await CourseCohortService.get_cohort_telemetrics(db, course_cohort_id)

                                                                        

@router.post("/enroll", response_model=StudentEnrollmentResponse, status_code=status.HTTP_201_CREATED)
async def enroll_student(
    enroll_data: StudentEnrollmentCreate,
    db: Prisma = Depends(get_db)
):
                                                        
    return await CourseCohortService.enroll_student(db, enroll_data)

@router.get("/student/{student_id}/enrollments", response_model=List[CourseCohortResponse])
async def get_student_enrollments(
    student_id: UUID,
    db: Prisma = Depends(get_db)
):
                                                         
    return await CourseCohortService.get_student_enrollments(db, student_id)

                                                                      

@router.post("/learning-sessions", response_model=SessionResponse, status_code=status.HTTP_201_CREATED)
async def create_learning_session(
    session_data: SessionCreate,
    db: Prisma = Depends(get_db)
):
                                       
    session = await LearningSessionService.create_session(db, session_data)
    return session

@router.get("/learning-sessions/{learning_session_id}", response_model=SessionResponse)
async def get_learning_session(
    learning_session_id: UUID,
    db: Prisma = Depends(get_db)
):
                                    
    session = await LearningSessionService.get_session(db, learning_session_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Learning session not found"
        )
    return session

@router.get("/users/{user_id}/learning-sessions/active", response_model=SessionResponse)
async def get_active_learning_session(
    user_id: UUID,
    db: Prisma = Depends(get_db)
):
                                            
    session = await LearningSessionService.get_active_session(db, user_id)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active learning session found"
        )
    return session

@router.get("/users/{user_id}/learning-sessions", response_model=List[SessionResponse])
async def get_user_learning_sessions(
    user_id: UUID,
    limit: int = 10,
    db: Prisma = Depends(get_db)
):
                                             
    sessions = await LearningSessionService.get_user_sessions(db, user_id, limit)
    return sessions

@router.patch("/learning-sessions/{learning_session_id}", response_model=SessionResponse)
async def update_learning_session(
    learning_session_id: UUID,
    updates: SessionUpdate,
    db: Prisma = Depends(get_db)
):
                                         
    session = await LearningSessionService.update_session(db, learning_session_id, updates)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Learning session not found"
        )
    return session

@router.post("/learning-sessions/{learning_session_id}/end", response_model=SessionResponse)
async def end_learning_session(
    learning_session_id: UUID,
    focus_score: float = None,
    db: Prisma = Depends(get_db)
):
                                
    session = await LearningSessionService.end_session(db, learning_session_id, focus_score)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Learning session not found"
        )
    return session

@router.post("/learning-sessions/documents")
async def add_document_to_learning_session(
    data: SessionDocumentAdd,
    db: Prisma = Depends(get_db)
):
                                              
    success = await LearningSessionService.add_document_to_session(
        db, data.learning_session_id, data.document_id
    )
    return {"success": success}

                                                              

@router.post("/activities", response_model=SessionActivityResponse, status_code=status.HTTP_201_CREATED)
async def log_activity(
    activity_data: SessionActivityCreate,
    db: AsyncSession = Depends(get_events_db)
):
                                         
    activity = await ActivityService.log_activity(db, activity_data)
    return activity

@router.get("/learning-sessions/{learning_session_id}/activities", response_model=List[SessionActivityResponse])
async def get_learning_session_activities(
    learning_session_id: UUID,
    limit: int = 50,
    db: AsyncSession = Depends(get_events_db)
):
                                               
    activities = await ActivityService.get_session_activities(db, learning_session_id, limit)
    return activities

@router.post("/activities/section-view")
async def log_section_view(
    learning_session_id: UUID,
    user_id: UUID,
    document_id: UUID,
    section_id: UUID,
    previous_section_id: UUID = None,
    db: AsyncSession = Depends(get_events_db)
):
\
\
\
       
    await ActivityService.log_section_view(
        db=db,
        learning_session_id=learning_session_id,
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
