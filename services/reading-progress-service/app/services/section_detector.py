from prisma import Prisma
from typing import Optional, Dict
from uuid import UUID
import logging

logger = logging.getLogger(__name__)

class SectionDetector:
    """
    Detects when user has moved to a new section
    Based on scroll position and section boundaries
    """
    
    @staticmethod
    async def get_section_info(db: Prisma, section_id: UUID) -> Optional[Dict]:
        """Get section information"""
        
        row = await db.document_sections.find_unique(where={"section_id": str(section_id)})
        
        if row:
            return {
                "section_id": row.section_id,
                "document_id": row.document_id,
                "section_number": row.section_number,
                "section_title": row.section_title,
                "depth_level": row.depth_level
            }
        return None
    
    @staticmethod
    async def get_next_section(
        db: Prisma,
        document_id: UUID,
        current_section_number: int
    ) -> Optional[str]:
        """Get the next section in the document"""
        
        row = await db.document_sections.find_first(
            where={
                "document_id": str(document_id),
                "section_number": {"gt": current_section_number}
            },
            order={"section_number": "asc"}
        )
        
        return row.section_id if row else None
    
    @staticmethod
    async def get_previous_section(
        db: Prisma,
        document_id: UUID,
        current_section_number: int
    ) -> Optional[str]:
        """Get the previous section in the document"""
        
        row = await db.document_sections.find_first(
            where={
                "document_id": str(document_id),
                "section_number": {"lt": current_section_number}
            },
            order={"section_number": "desc"}
        )
        
        return row.section_id if row else None
    
    @staticmethod
    async def get_section_by_page(
        db: Prisma,
        document_id: UUID,
        page_number: int
    ) -> Optional[str]:
        """Get section ID for a specific page/slide number"""
        
        row = await db.document_sections.find_first(
            where={
                "document_id": str(document_id),
                "page_number": page_number
            }
        )
        
        return row.section_id if row else None

    @staticmethod
    async def calculate_document_progress(
        db: Prisma,
        document_id: UUID,
        current_section_number: int
    ) -> float:
        """Calculate overall document progress percentage"""
        
        total_sections = await db.document_sections.count(
            where={"document_id": str(document_id)}
        )
        
        # Find the maximum section number for this document
        # Prisma find_first with order is a good way to get MAX
        max_section = await db.document_sections.find_first(
            where={"document_id": str(document_id)},
            order={"section_number": "desc"}
        )
        
        if total_sections > 0 and max_section:
            return (current_section_number / max_section.section_number) * 100
        return 0.0
