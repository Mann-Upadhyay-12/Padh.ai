from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status, BackgroundTasks
from fastapi.responses import FileResponse
from prisma import Prisma
from uuid import UUID
from typing import Optional
import logging

from app.database import get_db
from app.schemas.document import DocumentResponse, DocumentCreate
from app.services.document_service import DocumentService
from app.services.parser_service import parser_service
from app.services.section_extractor import SectionExtractor
from app.services.storage_service import StorageService
from app.workers.processing_worker import process_document

router = APIRouter()
logger = logging.getLogger(__name__)
storage_service = StorageService()
section_extractor = SectionExtractor()

@router.get("/health")
def documents_health():
    return {"status": "ok"}

@router.get("/{document_id}/download")
async def download_document(document_id: UUID, db: Prisma = Depends(get_db)):
    """Get document file by ID"""
    logger.info(f"Downloading document: {document_id}")
    document = await db.documents.find_unique(where={"document_id": str(document_id)})
    if not document:
        logger.error(f"Document not found in DB: {document_id}")
        raise HTTPException(status_code=404, detail="Document not found")
    
    if not document.file_path:
        logger.error(f"Document has no file_path: {document_id}")
        raise HTTPException(status_code=404, detail="File path not found")
    
    import os
    logger.info(f"Actual file path: {document.file_path}")
    if not os.path.exists(document.file_path):
        logger.error(f"File DOES NOT exist on disk: {document.file_path}")
        # Try absolute path just in case
        abs_path = os.path.abspath(document.file_path)
        logger.info(f"Absolute path checked: {abs_path}")
        if not os.path.exists(abs_path):
            raise HTTPException(status_code=404, detail="File not found on disk")
        path_to_serve = abs_path
    else:
        path_to_serve = document.file_path
        
    return FileResponse(
        path=path_to_serve,
        filename=document.title,
        media_type="application/pdf" if document.source_type == "pdf" else "video/mp4" if document.source_type == "video" else "application/octet-stream"
    )

@router.get("/{document_id}/metadata/{key}")
async def get_document_metadata(document_id: UUID, key: str, db: Prisma = Depends(get_db)):
    """Get specific metadata for a document"""
    metadata = await db.document_metadata.find_unique(
        where={
            "document_id_key": {
                "document_id": str(document_id),
                "key": key
            }
        }
    )
    if not metadata:
        raise HTTPException(status_code=404, detail="Metadata not found")
    return metadata

@router.post("/upload", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    user_id: UUID = Form(...),
    title: Optional[str] = Form(None),
    subject_id: Optional[UUID] = Form(None),
    grade_id: Optional[UUID] = Form(None),
    is_public: bool = Form(False),
    course_cohort_id: Optional[UUID] = Form(None),
    file: UploadFile = File(...),
    db: Prisma = Depends(get_db)
):
    """
    Upload and process a document or video.
    1. Save file to storage
    2. Create DB record
    3. If PDF: Parse text and extract sections (Via Celery)
    4. If batch_id provided: Link to batch
    """
    
    # 1. Save file
    content = await file.read()
    save_result = await storage_service.save_file(content, file.filename, str(user_id))
    
    if not save_result['success']:
        raise HTTPException(status_code=500, detail="Failed to save file")
    
    # Determine type
    file_ext = file.filename.split('.')[-1].lower()
    source_type = "pdf" if file_ext == "pdf" else "ppt" if file_ext in ["pptx", "ppt"] else "video" if file_ext in ["mp4", "mov", "avi"] else "other"
    
    # 2. Create DB record
    doc_data = DocumentCreate(
        user_id=user_id,
        title=title or file.filename,
        source_type=source_type,
        file_path=save_result['file_path'],
        file_size_bytes=save_result['file_size'],
        file_hash=save_result['file_hash'],
        subject_id=subject_id,
        grade_id=grade_id,
        is_public=is_public,
        course_cohort_id=batch_id # Note: DocumentCreate schema might still use course_cohort_id field name internally, but we map it to batch_id in DB
    )
    
    document = await DocumentService.create_document(db, doc_data)
    
    # 3. Process PDF or PPT if applicable (Now using Celery)
    if source_type in ["pdf", "ppt"]:
        process_document.delay(document.document_id, save_result['file_path'])
    else:
        # For non-document (videos), mark as ready immediately
        await db.documents.update(where={"document_id": document.document_id}, data={"processing_status": "ready"})

    # 4. Link to cohort if provided
    if course_cohort_id:
        try:
            await db.course_cohort_documents.create(
                data={
                    "course_cohort_id": str(course_cohort_id),
                    "document_id": document.document_id,
                    "added_by": str(user_id)
                }
            )
            logger.info(f"Linked document {document.document_id} to cohort {course_cohort_id}")
        except Exception as e:
            logger.error(f"Failed to link document {document.document_id} to cohort {course_cohort_id}: {str(e)}")

    return document
