from prisma import Prisma
from datetime import datetime, timedelta
from typing import Optional, List
from uuid import UUID
from fastapi import HTTPException
import logging

from app.schemas.session import (
    SessionCreate, SessionUpdate, SessionResponse,
    TeacherSessionCreate, StudentEnrollmentCreate, TeacherSessionDocumentAdd
)
from app.messaging.publisher import message_publisher
import random
import string

logger = logging.getLogger(__name__)

class TeacherSessionService:
    
    @staticmethod
    def _generate_session_code(length: int = 8) -> str:
        return ''.join(random.choices(string.ascii_uppercase + string.digits, k=length))

    @staticmethod
    async def create_teacher_session(
        db: Prisma,
        session_data: TeacherSessionCreate
    ):
        """Create a new teacher session (batch)"""
        
        # Ensure unique session code
        while True:
            code = TeacherSessionService._generate_session_code()
            existing = await db.teacher_sessions.find_unique(where={"session_code": code})
            if not existing:
                break
        
        new_session = await db.teacher_sessions.create(
            data={
                "teacher_id": str(session_data.teacher_id),
                "college_id": str(session_data.college_id),
                "subject_id": str(session_data.subject_id) if session_data.subject_id else None,
                "grade_id": str(session_data.grade_id) if session_data.grade_id else None,
                "title": session_data.title,
                "description": session_data.description,
                "session_code": code,
                "session_type": session_data.session_type,
                "status": "active", # Default to active for now
                "max_students": session_data.max_students,
                "is_public": session_data.is_public,
                "visibility": session_data.visibility,
                "allow_self_enroll": session_data.allow_self_enroll
            }
        )
        
        logger.info(f"Created teacher session {new_session.session_id} with code {new_session.session_code}")
        return new_session

    @staticmethod
    async def get_session_participants(db: Prisma, session_id: UUID):
        """Get all participants in a session (teacher + students)"""
        session = await db.teacher_sessions.find_unique(
            where={"session_id": str(session_id)},
            include={"student_enrollments": {"include": {"user": True}}}
        )
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        # Get Teacher (Creator)
        teacher = await db.user.find_unique(where={"user_id": session.teacher_id})
        
        participants = []
        if teacher:
            participants.append({
                "user_id": teacher.user_id,
                "first_name": teacher.first_name,
                "last_name": teacher.last_name,
                "email": teacher.email,
                "role": "creator", # Original teacher is creator
                "profile_picture_url": teacher.profile_picture_url
            })
        
        for enrollment in session.student_enrollments:
            user = enrollment.user
            if user:
                participants.append({
                    "user_id": user.user_id,
                    "first_name": user.first_name,
                    "last_name": user.last_name,
                    "email": user.email,
                    "role": user.role,
                    "profile_picture_url": user.profile_picture_url
                })
        
        return {"session_id": session_id, "participants": participants}

    @staticmethod
    async def enroll_student(
        db: Prisma,
        enroll_data: StudentEnrollmentCreate
    ):
        """Enroll a student in a teacher session using code"""
        
        # Find session by code
        session = await db.teacher_sessions.find_unique(where={"session_code": enroll_data.session_code})
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        if not session.allow_self_enroll:
            raise HTTPException(status_code=403, detail="Self-enrollment not allowed for this session")
            
        # Check if already enrolled
        existing = await db.student_enrollments.find_first(
            where={
                "student_id": str(enroll_data.student_id),
                "teacher_session_id": session.session_id
            }
        )
        if existing:
            raise HTTPException(status_code=400, detail="Student already enrolled")
            
        new_enrollment = await db.student_enrollments.create(
            data={
                "student_id": str(enroll_data.student_id),
                "teacher_session_id": session.session_id,
                "status": "active"
            }
        )
        
        logger.info(f"Student {enroll_data.student_id} enrolled in session {session.session_id}")
        return new_enrollment

    @staticmethod
    async def add_document_to_teacher_session(
        db: Prisma,
        doc_data: TeacherSessionDocumentAdd
    ) -> bool:
        """Link a document to a teacher session"""
        
        # Check if already exists
        existing = await db.teacher_session_documents.find_unique(
            where={
                "teacher_session_id_document_id": {
                    "teacher_session_id": str(doc_data.session_id),
                    "document_id": str(doc_data.document_id)
                }
            }
        )
        
        if existing:
            return True
            
        await db.teacher_session_documents.create(
            data={
                "teacher_session_id": str(doc_data.session_id),
                "document_id": str(doc_data.document_id),
                "display_order": doc_data.display_order,
                "is_mandatory": doc_data.is_mandatory
            }
        )
        
        logger.info(f"Document {doc_data.document_id} added to teacher session {doc_data.session_id}")
        return True

    @staticmethod
    async def get_teacher_sessions(db: Prisma, teacher_id: UUID):
        return await db.teacher_sessions.find_many(where={"teacher_id": str(teacher_id)})

    @staticmethod
    async def get_student_enrollments(db: Prisma, student_id: UUID):
        enrollments = await db.student_enrollments.find_many(
            where={"student_id": str(student_id)},
            include={"teacher_sessions": True}
        )
        # Flatten the result to return teacher sessions directly if needed, or adjust based on schema
        # In introspected schema, it might be named differently. Let's return the sessions.
        # Actually prisma client generation might name things differently.
        return [e.teacher_sessions for e in enrollments if e.teacher_sessions]

class SessionService:
    
    @staticmethod
    async def create_session(
        db: Prisma,
        session_data: SessionCreate
    ):
        """Create a new study session"""
        
        new_session = await db.study_sessions.create(
            data={
                "user_id": str(session_data.user_id),
                "session_type": session_data.session_type,
                "is_public": session_data.is_public,
                "start_time": datetime.utcnow()
            }
        )
        
        # Publish event
        await message_publisher.publish_session_started({
            'session_id': str(new_session.session_id),
            'user_id': str(new_session.user_id),
            'start_time': new_session.start_time.isoformat(),
            'session_type': new_session.session_type
        })
        
        logger.info(f"Created session {new_session.session_id} for user {new_session.user_id}")
        return new_session
    
    @staticmethod
    async def get_session(
        db: Prisma,
        session_id: UUID
    ):
        """Get session by ID"""
        return await db.study_sessions.find_unique(where={"session_id": str(session_id)})
    
    @staticmethod
    async def get_active_session(
        db: Prisma,
        user_id: UUID
    ):
        """Get user's currently active session"""
        return await db.study_sessions.find_first(
            where={
                "user_id": str(user_id),
                "end_time": None
            },
            order={"start_time": "desc"}
        )
    
    @staticmethod
    async def update_session(
        db: Prisma,
        session_id: UUID,
        updates: SessionUpdate
    ):
        """Update session details"""
        
        update_data = updates.model_dump(exclude_unset=True)
        # Convert datetime objects to strings for Prisma if needed, but prisma-client-py usually handles them
        
        return await db.study_sessions.update(
            where={"session_id": str(session_id)},
            data=update_data
        )
    
    @staticmethod
    async def end_session(
        db: Prisma,
        session_id: UUID,
        focus_score: Optional[float] = None
    ):
        """End a study session"""
        
        session = await SessionService.get_session(db, session_id)
        if not session:
            return None
        
        end_time = datetime.utcnow()
        duration = int((end_time - session.start_time).total_seconds() / 60)
        
        updated = await db.study_sessions.update(
            where={"session_id": str(session_id)},
            data={
                "end_time": end_time,
                "duration_minutes": duration,
                "focus_score": focus_score
            }
        )
        
        logger.info(f"Ended session {session_id}, duration: {duration} minutes")
        return updated
    
    @staticmethod
    async def add_document_to_session(
        db: Prisma,
        session_id: UUID,
        document_id: UUID
    ) -> bool:
        """Add a document to a session"""
        
        # Check if already exists
        existing = await db.session_documents.find_unique(
            where={
                "session_id_document_id": {
                    "session_id": str(session_id),
                    "document_id": str(document_id)
                }
            }
        )
        
        if existing:
            return True
        
        await db.session_documents.create(
            data={
                "session_id": str(session_id),
                "document_id": str(document_id)
            }
        )
        
        logger.info(f"Added document {document_id} to session {session_id}")
        return True
    
    @staticmethod
    async def get_user_sessions(
        db: Prisma,
        user_id: UUID,
        limit: int = 10
    ):
        """Get user's recent sessions"""
        return await db.study_sessions.find_many(
            where={"user_id": str(user_id)},
            order={"start_time": "desc"},
            take=limit
        )
    
    @staticmethod
    async def increment_notes_count(
        db: Prisma,
        session_id: UUID
    ):
        """Increment notes created count"""
        session = await db.study_sessions.find_unique(where={"session_id": str(session_id)})
        if session:
            await db.study_sessions.update(
                where={"session_id": str(session_id)},
                data={"notes_created_count": (session.notes_created_count or 0) + 1}
            )
    
    @staticmethod
    async def increment_questions_count(
        db: Prisma,
        session_id: UUID
    ):
        """Increment questions asked count"""
        session = await db.study_sessions.find_unique(where={"session_id": str(session_id)})
        if session:
            await db.study_sessions.update(
                where={"session_id": str(session_id)},
                data={"questions_asked_count": (session.questions_asked_count or 0) + 1}
            )
