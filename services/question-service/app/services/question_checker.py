from prisma import Prisma
from typing import Optional, Dict
from uuid import UUID
import logging

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

class QuestionChecker:
                                                 
    
    @staticmethod
    async def check_questions_for_section(
        db: Prisma,
        section_id: UUID
    ) -> Dict:
\
\
\
           
        
                                                                   
        sku = await db.session_knowledge_units.find_first(
            where={
                "source_type": 'document_section',
                "source_ref_id": str(section_id)
            }
        )
        
        if not sku:
            logger.info(f"No knowledge unit found for section {section_id}")
            return {
                'has_questions': False,
                'question_count': 0,
                'needs_generation': True,
                'sku_exists': False
            }
        
                                                       
        question_count = await db.questions.count(
            where={
                "session_knowledge_unit_id": sku.sku_id
            }
        )
        
        has_questions = question_count >= settings.MIN_QUESTIONS_PER_SECTION
        needs_generation = not has_questions
        
        logger.info(
            f"Section {section_id}: {question_count} questions found, "
            f"needs_generation: {needs_generation}"
        )
        
        return {
            'has_questions': has_questions,
            'question_count': question_count,
            'needs_generation': needs_generation,
            'sku_exists': True,
            'sku_id': sku.sku_id
        }
    
    @staticmethod
    async def get_questions_for_section(
        db: Prisma,
        section_id: UUID,
        limit: int = None
    ) -> list:
                                         
        
                            
        sku = await db.session_knowledge_units.find_first(
            where={
                "source_type": 'document_section',
                "source_ref_id": str(section_id)
            }
        )
        
        if not sku:
            return []
        
                       
        return await db.questions.find_many(
            where={
                "session_knowledge_unit_id": sku.sku_id
            },
            order={"created_at": "desc"},
            take=limit
        )
    
    @staticmethod
    async def create_knowledge_unit_if_not_exists(
        db: Prisma,
        session_id: UUID,
        section_id: UUID,
        content_text: str
    ) -> str:
                                                                       
        
                         
        existing = await db.session_knowledge_units.find_first(
            where={
                "source_type": 'document_section',
                "source_ref_id": str(section_id)
            }
        )
        
        if existing:
            return existing.sku_id
        
                    
        sku = await db.session_knowledge_units.create(
            data={
                "session_id": str(session_id),
                "source_type": 'document_section',
                "source_ref_id": str(section_id),
                "content_text": content_text
            }
        )
        
        logger.info(f"Created knowledge unit {sku.sku_id} for section {section_id}")
        return sku.sku_id
