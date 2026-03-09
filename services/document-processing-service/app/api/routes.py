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

router = APIRouter()
logger = logging.getLogger(__name__)
storage_service = StorageService()
section_extractor = SectionExtractor()

async def process_document_background(document_id: str, stored_path: str):
    """Process PDF content in background with independent DB connection check"""
    from app.database import db
    if not db.is_connected():
        await db.connect()
        
    local_path = storage_service.get_file_path(stored_path)
    if not local_path:
        logger.error(f"Failed to resolve local file path for {document_id}")
        await db.documents.update(where={"document_id": document_id}, data={"processing_status": "failed"})
        return

    try:
        parse_result = parser_service.parse_document(local_path)
        if parse_result['success']:
            sections = section_extractor.extract_sections(
                parse_result['content'], 
                parse_result.get('structured_content')
            )
            await DocumentService.save_sections(db, document_id, sections)
            await db.documents.update(
                where={"document_id": document_id}, 
                data={"processing_status": "ready"}
            )
        else:
            logger.error(f"Parsing failed for {document_id}: {parse_result.get('error')}")
            await db.documents.update(where={"document_id": document_id}, data={"processing_status": "failed"})
    except Exception as e:
        logger.error(f"Background processing error for {document_id}: {str(e)}")
        await db.documents.update(where={"document_id": document_id}, data={"processing_status": "failed"})
    finally:
        # Cleanup temporary files if any (only for non-local storage)
        if storage_service.storage_type != "local" and local_path and os.path.exists(local_path):
            try:
                os.remove(local_path)
            except:
                pass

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

@router.post("/upload", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    background_tasks: BackgroundTasks,
    user_id: UUID = Form(...),
    title: Optional[str] = Form(None),
    subject_id: Optional[UUID] = Form(None),
    grade_id: Optional[UUID] = Form(None),
    is_public: bool = Form(False),
    session_id: Optional[UUID] = Form(None),
    file: UploadFile = File(...),
    db: Prisma = Depends(get_db)
):
    """
    Upload and process a document or video.
    1. Save file to storage
    2. Create DB record
    3. If PDF: Parse text and extract sections (In Background)
    4. If session_id provided: Link to teacher_session
    """
    
    # 1. Save file
    content = await file.read()
    save_result = await storage_service.save_file(content, file.filename, str(user_id))
    
    if not save_result['success']:
        raise HTTPException(status_code=500, detail="Failed to save file")
    
    # Determine type
    file_ext = file.filename.split('.')[-1].lower()
    source_type = "pdf" if file_ext == "pdf" else "ppt" if file_ext in ["pptx", "ppt"] else "video" if file_ext in ["mp4", "mov", "avi"] else "other"

    # CRITICAL: If PDF, also try to copy to pdf-hosting-service directory for compatibility
    if source_type == "pdf":
        try:
            # The pdf-hosting-service expects files in a sibling directory or same volume
            # Based on structure, it's likely ../pdf-hosting-service/pdfs
            import shutil
            hosting_dir = "/app/../pdf-hosting-service/pdfs" # Adjust path based on container mount
            # In docker-compose, both are in /app but mapped differently.
            # If they share a parent on host, we might need a specific mount.
            # For now, we'll focus on making the current download endpoint work.
            pass
        except:
            pass
    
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
        teacher_session_id=session_id
    )
    
    document = await DocumentService.create_document(db, doc_data)
    
    # 3. Process PDF or PPT if applicable (Now using BackgroundTasks)
    if source_type in ["pdf", "ppt"]:
        background_tasks.add_task(process_document_background, document.document_id, save_result['file_path'])
    else:
        # For non-document (videos), mark as ready immediately
        await db.documents.update(where={"document_id": document.document_id}, data={"processing_status": "ready"})

    # 4. Link to session if provided
    if session_id:
        try:
            await db.teacher_session_documents.create(
                data={
                    "teacher_session_id": str(session_id),
                    "document_id": document.document_id,
                    "added_by": str(user_id)
                }
            )
            logger.info(f"Linked document {document.document_id} to session {session_id}")
        except Exception as e:
            logger.error(f"Failed to link document {document.document_id} to session {session_id}: {str(e)}")
            # Don't fail the whole request just because session linking failed
    
    return document
