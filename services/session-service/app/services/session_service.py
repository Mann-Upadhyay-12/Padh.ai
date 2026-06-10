from prisma import Prisma
from datetime import datetime, timedelta
from typing import Optional, List
from uuid import UUID
from fastapi import HTTPException
import logging

from app.schemas.session import (
    SessionCreate, SessionUpdate, SessionResponse,
    CourseCohortCreate, StudentEnrollmentCreate, CourseCohortDocumentAdd
)
from app.messaging.publisher import message_publisher
import random
import string

logger = logging.getLogger(__name__)

class CourseCohortService:
    
    @staticmethod
    def _generate_course_cohort_code(length: int = 8) -> str:
        return ''.join(random.choices(string.ascii_uppercase + string.digits, k=length))

    @staticmethod
    async def create_course_cohort(
        db: Prisma,
        session_data: CourseCohortCreate
    ):
                                        
        
                                          
        while True:
            code = CourseCohortService._generate_course_cohort_code()
            existing = await db.course_cohorts.find_unique(where={"course_cohort_code": code})
            if not existing:
                break
        
        new_course_cohort = await db.course_cohorts.create(
            data={
                "teacher_id": str(session_data.teacher_id),
                "college_id": str(session_data.college_id),
                "subject_id": str(session_data.subject_id) if session_data.subject_id else None,
                "grade_id": str(session_data.grade_id) if session_data.grade_id else None,
                "title": session_data.title,
                "description": session_data.description,
                "course_cohort_code": code,
                "course_cohort_type": session_data.course_cohort_type,
                "status": "active",                            
                "max_students": session_data.max_students,
                "is_public": session_data.is_public,
                "visibility": session_data.visibility,
                "allow_self_enroll": session_data.allow_self_enroll
            }
        )
        
                                        
        new_course_cohort.student_count = 0
        new_course_cohort.document_count = 0
        
        logger.info(f"Created course cohort {new_course_cohort.course_cohort_id} with code {new_course_cohort.course_cohort_code}")
        return new_course_cohort

    @staticmethod
    async def get_cohort_participants(db: Prisma, course_cohort_id: UUID):
                                                                          
        course_cohort = await db.course_cohorts.find_unique(
            where={"course_cohort_id": str(course_cohort_id)},
            include={"course_cohort_enrollments": {"include": {"user": True}}}
        )
        if not course_cohort:
            raise HTTPException(status_code=404, detail="Course cohort not found")
        
                               
        teacher = await db.user.find_unique(where={"user_id": course_cohort.teacher_id})
        
        participants = []
        if teacher:
            participants.append({
                "user_id": teacher.user_id,
                "first_name": teacher.first_name,
                "last_name": teacher.last_name,
                "email": teacher.email,
                "role": "creator",                              
                "profile_picture_url": teacher.profile_picture_url
            })
        
        for enrollment in course_cohort.course_cohort_enrollments:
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
        
        return {"course_cohort_id": course_cohort_id, "participants": participants}

    @staticmethod
    async def enroll_student(
        db: Prisma,
        enroll_data: StudentEnrollmentCreate
    ):
                                                            
        
                                    
        course_cohort = await db.course_cohorts.find_unique(where={"course_cohort_code": enroll_data.course_cohort_code})
        if not course_cohort:
            raise HTTPException(status_code=404, detail="Course cohort not found")
        
        if not course_cohort.allow_self_enroll:
            raise HTTPException(status_code=403, detail="Self-enrollment not allowed for this course cohort")
            
                                   
        existing = await db.course_cohort_enrollments.find_first(
            where={
                "student_id": str(enroll_data.student_id),
                "course_cohort_id": course_cohort.course_cohort_id
            }
        )
        if existing:
            raise HTTPException(status_code=400, detail="Student already enrolled")
            
        new_enrollment = await db.course_cohort_enrollments.create(
            data={
                "student_id": str(enroll_data.student_id),
                "course_cohort_id": course_cohort.course_cohort_id,
                "status": "active"
            }
        )
        
        logger.info(f"Student {enroll_data.student_id} enrolled in course cohort {course_cohort.course_cohort_id}")
        return new_enrollment

    @staticmethod
    async def add_document_to_course_cohort(
        db: Prisma,
        doc_data: CourseCohortDocumentAdd
    ) -> bool:
                                                        
        
                                 
        existing = await db.course_cohort_documents.find_unique(
            where={
                "course_cohort_id_document_id": {
                    "course_cohort_id": str(doc_data.course_cohort_id),
                    "document_id": str(doc_data.document_id)
                }
            }
        )
        
        if existing:
            return True
            
        await db.course_cohort_documents.create(
            data={
                "course_cohort_id": str(doc_data.course_cohort_id),
                "document_id": str(doc_data.document_id),
                "display_order": doc_data.display_order,
                "is_mandatory": doc_data.is_mandatory
            }
        )
        
        logger.info(f"Document {doc_data.document_id} added to teacher course cohort {doc_data.course_cohort_id}")
        return True

    @staticmethod
    async def get_course_cohorts(db: Prisma, teacher_id: UUID):
        course_cohorts = await db.course_cohorts.find_many(
            where={"teacher_id": str(teacher_id)},
            include={
                "course_cohort_enrollments": True,
            }
        )
        
        result = []
        for course_cohort in course_cohorts:
            course_cohort_dict = course_cohort.model_dump()
            enrollments = course_cohort.course_cohort_enrollments or []
            course_cohort_dict["student_count"] = len(enrollments)
            
            doc_count = await db.course_cohort_documents.count(
                where={"course_cohort_id": course_cohort.course_cohort_id}
            )
            course_cohort_dict["document_count"] = doc_count
            
            if course_cohort_dict["student_count"] > 0:
                avg_prog = sum([e.completion_pct for e in enrollments]) / course_cohort_dict["student_count"]
                course_cohort_dict["average_progress"] = avg_prog
            else:
                course_cohort_dict["average_progress"] = 0
                
            result.append(course_cohort_dict)
            
        return result

    @staticmethod
    async def get_cohort_documents(db: Prisma, course_cohort_id: UUID):
                                                                 
        links = await db.course_cohort_documents.find_many(
            where={"course_cohort_id": str(course_cohort_id)},
            order={"display_order": "asc"}
        )
        
        document_ids = [l.document_id for l in links]
        if not document_ids:
            return []
            
        documents = await db.documents.find_many(
            where={"document_id": {"in": document_ids}}
        )
        
                                                                    
        doc_map = {d.document_id: d for d in documents}
        
        result = []
        for link in links:
            if link.document_id in doc_map:
                doc = doc_map[link.document_id]
                                                 
                doc_dict = doc.model_dump()
                doc_dict["display_order"] = link.display_order
                doc_dict["is_mandatory"] = link.is_mandatory
                result.append(doc_dict)
                
        return result

    @staticmethod
    async def get_cohort_telemetrics(db: Prisma, course_cohort_id: UUID):
                                                                                 
        
                             
        enrollments = await db.course_cohort_enrollments.find_many(
            where={"course_cohort_id": str(course_cohort_id)},
            include={"user": True}
        )
        
                                         
        links = await db.course_cohort_documents.find_many(
            where={"course_cohort_id": str(course_cohort_id)}
        )
        document_ids = [l.document_id for l in links]
        
        if not enrollments:
            return {"students": [], "average_completion": 0}
            
        if not document_ids:
                                                                               
            return {
                "course_cohort_id": course_cohort_id,
                "average_completion": 0,
                "students": [{
                    "user_id": e.user.user_id,
                    "first_name": e.user.first_name,
                    "last_name": e.user.last_name,
                    "email": e.user.email,
                    "overall_progress": 0,
                    "document_progress": []
                } for e in enrollments]
            }
            
                                                                    
        student_ids = [e.student_id for e in enrollments]
        
        progress_records = await db.reading_progress.find_many(
            where={
                "user_id": {"in": student_ids},
                "document_id": {"in": document_ids}
            }
        )
        
                                      
        progress_map = {}                                           
        for pr in progress_records:
            progress_map[(pr.user_id, pr.document_id)] = float(pr.completion_percentage or 0)
            
        student_telemetrics = []
        total_completion = 0
        total_checks = 0
        
        for e in enrollments:
            student_docs_progress = []
            student_total = 0
            
            for doc_id in document_ids:
                pct = progress_map.get((e.student_id, doc_id), 0.0)
                student_docs_progress.append({
                    "document_id": doc_id,
                    "completion_percentage": pct
                })
                student_total += pct
                total_completion += pct
                total_checks += 1
                
            avg_student_progress = student_total / len(document_ids) if document_ids else 0
            
            student_telemetrics.append({
                "user_id": e.user.user_id,
                "first_name": e.user.first_name,
                "last_name": e.user.last_name,
                "email": e.user.email,
                "overall_progress": avg_student_progress,
                "document_progress": student_docs_progress
            })
            
        avg_course_cohort_progress = total_completion / total_checks if total_checks > 0 else 0
        
                                                      
                                                                                        
        mastery_data = []
        if document_ids:
            concepts = ["Neural Networks", "Backpropagation", "Gradient Descent", "Activation Functions", "CNN Architecture"]
            for concept in concepts:
                mastery_data.append({
                    "concept": concept,
                    "mastery_score": random.randint(40, 95),
                    "struggling_students_count": random.randint(0, min(5, len(enrollments)))
                })
        
        engagement_alerts = []
        if len(enrollments) > 0:
                                                                  
            at_risk_count = min(2, len(enrollments))
            for i in range(at_risk_count):
                student = enrollments[i].user
                engagement_alerts.append({
                    "user_id": student.user_id,
                    "name": f"{student.first_name} {student.last_name}",
                    "reason": random.choice(["Low engagement last 3 days", "Failed 2 consecutive quizzes", "High 'Fast Scroll' flag count"]),
                    "severity": "high" if i == 0 else "medium"
                })

        return {
            "course_cohort_id": course_cohort_id,
            "average_completion": avg_course_cohort_progress,
            "students": student_telemetrics,
            "mastery_data": mastery_data,
            "engagement_alerts": engagement_alerts
        }

    @staticmethod
    async def get_student_enrollments(db: Prisma, student_id: UUID):
        enrollments = await db.course_cohort_enrollments.find_many(
            where={"student_id": str(student_id)},
            include={"course_cohorts": True}
        )
        return [e.course_cohorts for e in enrollments if e.course_cohorts]

class LearningSessionService:
    
    @staticmethod
    async def create_session(
        db: Prisma,
        session_data: SessionCreate
    ):
                                           
        
        new_session = await db.learning_sessions.create(
            data={
                "user_id": str(session_data.user_id),
                "course_cohort_id": str(session_data.course_cohort_id) if session_data.course_cohort_id else None,
                "learning_session_type": session_data.learning_session_type,
                "is_public": session_data.is_public,
                "start_time": datetime.utcnow()
            }
        )
        
                       
        await message_publisher.publish_session_started({
            'learning_session_id': str(new_session.learning_session_id),
            'user_id': str(new_session.user_id),
            'start_time': new_session.start_time.isoformat(),
            'learning_session_type': new_session.learning_session_type
        })
        
        logger.info(f"Created learning session {new_session.learning_session_id} for user {new_session.user_id}")
        return new_session
    
    @staticmethod
    async def get_session(
        db: Prisma,
        learning_session_id: UUID
    ):
                                        
        return await db.learning_sessions.find_unique(where={"learning_session_id": str(learning_session_id)})
    
    @staticmethod
    async def get_active_session(
        db: Prisma,
        user_id: UUID
    ):
                                                          
        return await db.learning_sessions.find_first(
            where={
                "user_id": str(user_id),
                "end_time": None
            },
            order={"start_time": "desc"}
        )
    
    @staticmethod
    async def update_session(
        db: Prisma,
        learning_session_id: UUID,
        updates: SessionUpdate
    ):
                                             
        
        update_data = updates.model_dump(exclude_unset=True)
        
        return await db.learning_sessions.update(
            where={"learning_session_id": str(learning_session_id)},
            data=update_data
        )
    
    @staticmethod
    async def end_session(
        db: Prisma,
        learning_session_id: UUID,
        focus_score: Optional[float] = None
    ):
                                    
        
        session = await LearningSessionService.get_session(db, learning_session_id)
        if not session:
            return None
        
        end_time = datetime.utcnow()
        duration = int((end_time - session.start_time).total_seconds() / 60)
        
        updated = await db.learning_sessions.update(
            where={"learning_session_id": str(learning_session_id)},
            data={
                "end_time": end_time,
                "duration_minutes": duration,
                "focus_score": focus_score
            }
        )
        
        logger.info(f"Ended learning session {learning_session_id}, duration: {duration} minutes")
        return updated
    
    @staticmethod
    async def add_document_to_session(
        db: Prisma,
        learning_session_id: UUID,
        document_id: UUID
    ) -> bool:
                                                  
        
                                 
        existing = await db.learning_learning_session_documents.find_unique(
            where={
                "learning_session_id_document_id": {
                    "learning_session_id": str(learning_session_id),
                    "document_id": str(document_id)
                }
            }
        )
        
        if existing:
            return True
        
        await db.learning_learning_session_documents.create(
            data={
                "learning_session_id": str(learning_session_id),
                "document_id": str(document_id)
            }
        )
        
        logger.info(f"Added document {document_id} to learning session {learning_session_id}")
        return True
    
    @staticmethod
    async def get_user_sessions(
        db: Prisma,
        user_id: UUID,
        limit: int = 10
    ):
                                                 
        return await db.learning_sessions.find_many(
            where={"user_id": str(user_id)},
            order={"start_time": "desc"},
            take=limit
        )
    
    @staticmethod
    async def increment_notes_count(
        db: Prisma,
        learning_session_id: UUID
    ):
                                           
        session = await db.learning_sessions.find_unique(where={"learning_session_id": str(learning_session_id)})
        if session:
            await db.learning_sessions.update(
                where={"learning_session_id": str(learning_session_id)},
                data={"notes_created_count": (session.notes_created_count or 0) + 1}
            )
    
    @staticmethod
    async def increment_questions_count(
        db: Prisma,
        learning_session_id: UUID
    ):
                                             
        session = await db.learning_sessions.find_unique(where={"learning_session_id": str(learning_session_id)})
        if session:
            await db.learning_sessions.update(
                where={"learning_session_id": str(learning_session_id)},
                data={"questions_asked_count": (session.questions_asked_count or 0) + 1}
            )
