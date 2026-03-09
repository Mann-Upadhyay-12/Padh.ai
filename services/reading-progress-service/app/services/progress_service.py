from prisma import Prisma
from datetime import datetime
from typing import Optional, Tuple
from uuid import UUID
import logging

from app.services.section_detector import SectionDetector
from app.clients.session_client import session_client
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

class ProgressService:
    
    @staticmethod
    async def update_progress(
        db: Prisma,
        user_id: UUID,
        document_id: UUID,
        section_id: UUID,
        scroll_percentage: float,
        session_id: Optional[UUID] = None
    ) -> Tuple[any, bool]:
        """
        Update reading progress and detect section changes
        Returns: (progress_record, section_changed)
        """
        
        # Get current progress
        current_progress = await db.reading_progress.find_unique(
            where={
                "user_id_document_id": {
                    "user_id": str(user_id),
                    "document_id": str(document_id)
                }
            }
        )
        
        # Get section info
        section_info = await SectionDetector.get_section_info(db, section_id)
        if not section_info:
            raise ValueError(f"Section {section_id} not found")
        
        # Detect section change
        section_changed = False
        previous_section_id = None
        
        if current_progress and current_progress.current_section_id != str(section_id):
            section_changed = True
            previous_section_id = current_progress.current_section_id
            logger.info(f"Section change detected for user {user_id}: {previous_section_id} -> {section_id}")
        
        # Calculate document completion percentage
        completion_percentage = await SectionDetector.calculate_document_progress(
            db,
            document_id,
            section_info['section_number']
        )
        
        # Upsert progress record
        progress = await db.reading_progress.upsert(
            where={
                "user_id_document_id": {
                    "user_id": str(user_id),
                    "document_id": str(document_id)
                }
            },
            data={
                "create": {
                    "user_id": str(user_id),
                    "document_id": str(document_id),
                    "current_section_id": str(section_id),
                    "completion_percentage": completion_percentage,
                    "last_read_at": datetime.utcnow()
                },
                "update": {
                    "current_section_id": str(section_id),
                    "completion_percentage": completion_percentage,
                    "last_read_at": datetime.utcnow()
                }
            }
        )
        
        # If section changed, notify session service
        if section_changed:
            await ProgressService._handle_section_change(
                user_id=user_id,
                document_id=document_id,
                section_id=section_id,
                previous_section_id=UUID(previous_section_id) if previous_section_id else None,
                session_id=session_id
            )
        
        return progress, section_changed
    
    @staticmethod
    async def _handle_section_change(
        user_id: UUID,
        document_id: UUID,
        section_id: UUID,
        previous_section_id: Optional[UUID],
        session_id: Optional[UUID]
    ):
        """
        Handle section change by notifying session service
        This is the CRITICAL part that triggers question checking
        """
        
        # Get or create session
        if not session_id:
            active_session = await session_client.get_active_session(user_id)
            if active_session:
                session_id = UUID(active_session['session_id'])
            else:
                # Create new session
                new_session = await session_client.create_session(user_id)
                if new_session:
                    session_id = UUID(new_session['session_id'])
        
        if session_id:
            # Notify session service - this publishes section_changed event
            await session_client.notify_section_view(
                session_id=session_id,
                user_id=user_id,
                document_id=document_id,
                section_id=section_id,
                previous_section_id=previous_section_id
            )
            logger.info(f"✓ Section change notification sent for section {section_id}")
        else:
            logger.warning(f"Could not notify section change - no session available")
    
    @staticmethod
    async def get_progress(
        db: Prisma,
        user_id: UUID,
        document_id: UUID
    ):
        """Get user's reading progress for a document"""
        return await db.reading_progress.find_unique(
            where={
                "user_id_document_id": {
                    "user_id": str(user_id),
                    "document_id": str(document_id)
                }
            }
        )
    
    @staticmethod
    async def get_user_progress_summary(
        db: Prisma,
        user_id: UUID,
        limit: int = 10
    ):
        """Get summary of user's reading progress across documents"""
        
        # Using raw SQL for complex joins and subqueries
        query = """
            SELECT 
                rp.document_id,
                d.title as document_title,
                rp.completion_percentage,
                rp.current_section_id,
                ds.section_title as current_section_title,
                ds.section_number as current_section_number,
                rp.last_read_at,
                (SELECT COUNT(*) FROM document_sections WHERE document_id = rp.document_id) as total_sections
            FROM reading_progress rp
            JOIN documents d ON rp.document_id = d.document_id
            LEFT JOIN document_sections ds ON rp.current_section_id = ds.section_id
            WHERE rp.user_id = $1
            ORDER BY rp.last_read_at DESC
            LIMIT $2
        """
        
        return await db.query_raw(query, str(user_id), limit)
    
    @staticmethod
    async def mark_section_completed(
        db: Prisma,
        user_id: UUID,
        document_id: UUID,
        section_id: UUID
    ):
        """Mark a section as completed (when user reaches end)"""
        
        await ProgressService.update_progress(
            db=db,
            user_id=user_id,
            document_id=document_id,
            section_id=section_id,
            scroll_percentage=100.0
        )
