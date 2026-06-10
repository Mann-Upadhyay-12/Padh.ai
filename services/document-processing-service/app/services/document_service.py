import logging
from prisma import Prisma
import httpx
from typing import List, Dict

from app.schemas.document import DocumentCreate

logger = logging.getLogger(__name__)

class DocumentService:
    @staticmethod
    async def create_document(db: Prisma, document_data: DocumentCreate):
\
\
           
        return await db.documents.create(
            data={
                "user_id": str(document_data.user_id),
                "title": document_data.title,
                "source_type": document_data.source_type,
                "file_path": document_data.file_path,
                "file_size_bytes": document_data.file_size_bytes,
                "file_hash": document_data.file_hash,
                "subject_id": str(document_data.subject_id) if document_data.subject_id else None,
                "grade_id": str(document_data.grade_id) if document_data.grade_id else None,
                "is_public": document_data.is_public,
                "batch_id": str(document_data.course_cohort_id) if document_data.course_cohort_id else None,
                "processing_status": "processing"
            }
        )

    @staticmethod
    async def save_sections(db: Prisma, document_id: str, sections: List[Dict]):
\
\
           
        saved_sections = []
        for section in sections:
            s = await db.document_sections.create(
                data={
                    "document_id": document_id,
                    "section_number": section['number'],
                    "section_title": section['title'],
                    "content_text": section['content'],
                    "depth_level": section['level'],
                    "page_number": section.get('page'),
                    "y_position": section.get('top')
                }
            )
            saved_sections.append(s)
        return saved_sections

    @staticmethod
    async def save_questions(db: Prisma, document_id: str, questions: List[Dict]):
\
\
           
        for q in questions:
            await db.questions.create(
                data={
                    "document_id": document_id,
                    "question_text": q['question'],
                    "question_type": q.get('type', 'objective'),
                    "difficulty_level": q.get('difficulty', 'medium'),
                    "options": q.get('options'),
                    "correct_answer": str(q.get('correct_answer')),
                    "explanation": q.get('explanation'),
                    "concept_tags": q.get('tags', []),
                    "ai_generated": True
                }
            )
        logger.info(f"Saved {len(questions)} questions for document {document_id}")

    @staticmethod
    async def save_concepts(db: Prisma, concepts: List[Dict]):
\
\
           
        created_concepts = []
        for c in concepts:
                                                     
            concept = await db.concepts.find_first(where={"name": c['name']})
            if not concept:
                concept = await db.concepts.create(
                    data={
                        "name": c['name'],
                        "description": c.get('description')
                    }
                )
            created_concepts.append(concept)
        return created_concepts

    @staticmethod
    async def link_section_to_concepts(db: Prisma, section_id: str, concept_names: List[str]):
\
\
           
        for name in concept_names:
            concept = await db.concepts.find_first(where={"name": name})
            if concept:
                                                                                   
                existing = await db.section_concepts.find_first(
                    where={
                        "section_id": section_id,
                        "concept_id": concept.concept_id
                    }
                )
                if not existing:
                    await db.section_concepts.create(
                        data={
                            "section_id": section_id,
                            "concept_id": concept.concept_id
                        }
                    )

    @staticmethod
    async def update_section_embedding(db: Prisma, section_id: str, embedding: List[float]):
\
\
           
        await db.document_sections.update(
            where={"section_id": section_id},
            data={"embedding": embedding}
        )

    @staticmethod
    async def save_master_summary(db: Prisma, document_id: str, master_summary: str):
\
\
           
        await db.document_metadata.upsert(
            where={
                "document_id_key": {
                    "document_id": document_id,
                    "key": "master_summary"
                }
            },
            data={
                "create": {
                    "document_id": document_id,
                    "key": "master_summary",
                    "value": {"content": master_summary}
                },
                "update": {
                    "value": {"content": master_summary},
                    "updated_at": None                                                                            
                }
            }
        )
        
                                         
        await db.documents.update(
            where={"document_id": document_id},
            data={"processing_status": "ready"}
        )

    @staticmethod
    async def create_document_with_event(
        db: Prisma,
        document_data: DocumentCreate
    ):
                                                                                       
        
        document = await DocumentService.create_document(db, document_data)
        
                                                   
                                                                     
                                               
        
        return document
