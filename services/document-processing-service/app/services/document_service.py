import logging
from prisma import Prisma
import httpx
from typing import List, Dict

from app.schemas.document import DocumentCreate

logger = logging.getLogger(__name__)

class DocumentService:
    @staticmethod
    async def create_document(db: Prisma, document_data: DocumentCreate):
        """
        Creates a new document record in the database using Prisma.
        """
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
                "teacher_session_id": str(document_data.teacher_session_id) if document_data.teacher_session_id else None,
                "processing_status": "processing"
            }
        )

    @staticmethod
    async def save_sections(db: Prisma, document_id: str, sections: List[Dict]):
        """
        Save extracted sections to database.
        """
        for section in sections:
            await db.document_sections.create(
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
        
        # Update document status to ready
        await db.documents.update(
            where={"document_id": document_id},
            data={"processing_status": "ready"}
        )

    @staticmethod
    async def create_document_with_event(
        db: Prisma,
        document_data: DocumentCreate
    ):
        """Create document and publish event (placeholder for actual event bus call)"""
        
        document = await DocumentService.create_document(db, document_data)
        
        # In a real system, you'd use RabbitMQ here
        # For now, keeping the HTTP call logic as reference if needed
        # but the user wanted core logic first.
        
        return document
