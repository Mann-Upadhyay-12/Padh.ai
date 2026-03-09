from prisma import Prisma
from typing import List, Optional
from uuid import UUID
import logging

from app.schemas.question import QuestionCreate, QuestionResponse
from app.services.question_checker import QuestionChecker

logger = logging.getLogger(__name__)

class QuestionService:
    
    @staticmethod
    async def create_question(
        db: Prisma,
        question_data: QuestionCreate
    ):
        """Create a new question"""
        
        return await db.questions.create(
            data={
                "session_id": str(question_data.session_id),
                "session_knowledge_unit_id": str(question_data.session_knowledge_unit_id) if question_data.session_knowledge_unit_id else None,
                "question_text": question_data.question_text,
                "question_type": question_data.question_type.value,
                "difficulty_level": question_data.difficulty_level.value if question_data.difficulty_level else None,
                "options": question_data.options,
                "correct_answer": question_data.correct_answer,
                "explanation": question_data.explanation,
                "concept_tags": question_data.concept_tags,
                "ai_generated": question_data.ai_generated
            }
        )
    
    @staticmethod
    async def create_questions_batch(
        db: Prisma,
        questions_data: List[QuestionCreate]
    ):
        """Create multiple questions in batch"""
        
        # Prisma Python client handles batch creation with create_many in some versions,
        # but for compatibility we can use a loop or execute_raw.
        # Let's use create_many if available or individual creates.
        
        created_questions = []
        for question_data in questions_data:
            q = await QuestionService.create_question(db, question_data)
            created_questions.append(q)
        
        logger.info(f"Created {len(created_questions)} questions in batch")
        return created_questions
    
    @staticmethod
    async def get_question(
        db: Prisma,
        question_id: UUID
    ):
        """Get a question by ID"""
        return await db.questions.find_unique(where={"question_id": str(question_id)})
    
    @staticmethod
    async def get_questions_for_session(
        db: Prisma,
        session_id: UUID
    ):
        """Get all questions for a session"""
        return await db.questions.find_many(
            where={"session_id": str(session_id)},
            order={"created_at": "desc"}
        )
    
    @staticmethod
    async def increment_question_usage(
        db: Prisma,
        question_id: UUID
    ):
        """Increment times_used counter"""
        
        question = await db.questions.find_unique(where={"question_id": str(question_id)})
        if question:
            await db.questions.update(
                where={"question_id": str(question_id)},
                data={"times_used": (question.times_used or 0) + 1}
            )
