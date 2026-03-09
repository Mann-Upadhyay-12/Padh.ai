from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from prisma import Prisma
from typing import List
from uuid import UUID

from app.database import get_db
from app.schemas.progress import (
    ProgressUpdate, ProgressResponse, DocumentProgressSummary
)
from app.services.progress_service import ProgressService
from app.services.section_detector import SectionDetector

router = APIRouter()

@router.post("/update", response_model=ProgressResponse)
async def update_reading_progress(
    progress_data: ProgressUpdate,
    db: Prisma = Depends(get_db)
):
    """
    Update user's reading progress
    CRITICAL ENDPOINT - Called by frontend when user scrolls
    """
    
    try:
        progress, section_changed = await ProgressService.update_progress(
            db=db,
            user_id=progress_data.user_id,
            document_id=progress_data.document_id,
            section_id=progress_data.section_id,
            scroll_percentage=progress_data.scroll_percentage,
            session_id=progress_data.session_id
        )
        
        response = ProgressResponse(
            user_id=UUID(progress.user_id),
            document_id=UUID(progress.document_id),
            current_section_id=UUID(progress.current_section_id) if progress.current_section_id else None,
            completion_percentage=float(progress.completion_percentage),
            last_read_at=progress.last_read_at,
            section_changed=section_changed
        )
        
        return response
        
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update progress: {str(e)}"
        )

@router.get("/user/{user_id}/document/{document_id}", response_model=ProgressResponse)
async def get_reading_progress(
    user_id: UUID,
    document_id: UUID,
    db: Prisma = Depends(get_db)
):
    """Get user's reading progress for a specific document"""
    
    progress = await ProgressService.get_progress(db, user_id, document_id)
    
    if not progress:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No reading progress found"
        )
    
    return ProgressResponse(
        user_id=UUID(progress.user_id),
        document_id=UUID(progress.document_id),
        current_section_id=UUID(progress.current_section_id) if progress.current_section_id else None,
        completion_percentage=float(progress.completion_percentage),
        last_read_at=progress.last_read_at,
        section_changed=False
    )

@router.get("/user/{user_id}/summary")
async def get_user_progress_summary(
    user_id: UUID,
    limit: int = 10,
    db: Prisma = Depends(get_db)
):
    """Get summary of user's reading progress across all documents"""
    
    summary = await ProgressService.get_user_progress_summary(db, user_id, limit)
    return {"progress": summary, "total": len(summary)}

@router.post("/section/{section_id}/complete")
async def mark_section_completed(
    section_id: UUID,
    user_id: UUID,
    document_id: UUID,
    db: Prisma = Depends(get_db)
):
    """Mark a section as completed"""
    
    await ProgressService.mark_section_completed(
        db=db,
        user_id=user_id,
        document_id=document_id,
        section_id=section_id
    )
    
    return {"success": True, "message": "Section marked as completed"}

@router.get("/section/{section_id}/info")
async def get_section_info(
    section_id: UUID,
    db: Prisma = Depends(get_db)
):
    """Get information about a section"""
    
    info = await SectionDetector.get_section_info(db, section_id)
    
    if not info:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Section not found"
        )
    
    return info

@router.get("/document/{document_id}/page/{page_number}")
async def get_section_id_by_page(
    document_id: UUID,
    page_number: int,
    db: Prisma = Depends(get_db)
):
    """Get section ID for a specific page/slide"""
    
    section_id = await SectionDetector.get_section_by_page(db, document_id, page_number)
    
    if not section_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Section for this page not found"
        )
    
    return {"section_id": section_id}
