from fastapi import APIRouter, Depends, HTTPException
from app.db.session import get_db
from prisma import Prisma
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime
from pathlib import Path

router = APIRouter()

class CourseCreate(BaseModel):
    name: str
    description: str = None

class NoteCreate(BaseModel):
    content: str
    type: str = "text"
    courseSlug: str
    topicSlug: str

class ProgressUpdate(BaseModel):
    courseSlug: str
    topicSlug: str
    progress: str

@router.post("/courses")
async def create_course(course: CourseCreate, user_id: str, db: Prisma = Depends(get_db)):
    new_course = await db.course.create(
        data={
            "name": course.name,
            "description": course.description,
            "users": {
                "create": {
                    "user_id": user_id
                }
            }
        }
    )
    return new_course

@router.get("/courses")
async def get_courses(user_id: str, db: Prisma = Depends(get_db)):
    user_courses = await db.usercourse.find_many(
        where={"user_id": user_id},
        include={"course": {"include": {"topics": {"include": {"pdfs": True}}}}}
    )
    return [uc.course for uc in user_courses]

async def get_or_create_course(course_name: str, db: Prisma):
    """Robustly fetch course, falling back to teacher_sessions if needed"""
    course = await db.course.find_unique(
        where={"name": course_name},
        include={"topics": {"include": {"pdfs": True, "notes": True, "summary": True}}}
    )
    
    if not course:
        # FALLBACK: Check if this exists as a teacher_session
        session = await db.teacher_sessions.find_first(
            where={"title": course_name}
        )
        if session:
            # Auto-create course record for this session
            await db.course.create(
                data={
                    "name": course_name,
                    "description": session.description,
                }
            )
            # Refetch with includes
            course = await db.course.find_unique(
                where={"name": course_name},
                include={"topics": {"include": {"pdfs": True, "notes": True, "summary": True}}}
            )
    
    return course

@router.get("/topics/{topic_slug}")
async def get_topic_data(topic_slug: str, course_name: str, db: Prisma = Depends(get_db)):
    # 1. Fetch course with topics (using robust helper)
    course = await get_or_create_course(course_name, db)
    if not course:
        raise HTTPException(status_code=404, detail=f"Course '{course_name}' not found")
    
    # 2. Find or create current topic
    topic = next((t for t in course.topics if t.name == topic_slug), None)
    if not topic:
        topic = await db.topic.create(
            data={
                "name": topic_slug,
                "orderIndex": len(course.topics) + 1,
                "course_id": course.id,
                "progress": "not_started"
            }
        )
    
    # 3. Fetch topic details
    topic_id = getattr(topic, 'id', None) or (topic['id'] if isinstance(topic, dict) else None)
    topic_full = await db.topic.find_unique(
        where={"id": topic_id}, 
        include={"pdfs": True, "notes": True, "summary": True}
    )
    if not topic_full:
        raise HTTPException(status_code=404, detail="Topic data not found")

    # 4. Prepare topic dict and fetch PDF sections
    topic_dict = topic_full.model_dump()
    for pdf_dict in topic_dict.get('pdfs', []):
        sections = await db.document_sections.find_many(
            where={"document_id": pdf_dict['id']},
            order={"section_number": "asc"}
        )
        pdf_dict['sections'] = [s.model_dump() for s in sections]

    # 5. Robust merging of uploaded documents from teacher_sessions / documents table
    # We look for ANY teacher_session that matches either the course ID or the title
    matching_sessions = await db.teacher_sessions.find_many(
        where={"OR": [{"session_id": course.id}, {"title": course_name}]}
    )
    session_ids = [s.session_id for s in matching_sessions]
    # Add course ID as fallback
    if course.id not in session_ids:
        session_ids.append(course.id)
    
    # Fetch documents linked to these sessions via direct field
    extra_docs_direct = await db.documents.find_many(
        where={"teacher_session_id": {"in": session_ids}}
    )
    
    # ALSO check the junction table (teacher_session_documents) - this is how 
    # the document-processing-service links uploaded files to sessions
    junction_links = await db.teacher_session_documents.find_many(
        where={"teacher_session_id": {"in": session_ids}}
    )
    junction_doc_ids = [link.document_id for link in junction_links]
    
    extra_docs_junction = await db.documents.find_many(
        where={"document_id": {"in": junction_doc_ids}}
    ) if junction_doc_ids else []
    
    # Merge both sources, de-duplicating by document_id
    seen_ids = {str(doc.document_id) for doc in extra_docs_direct}
    extra_docs = list(extra_docs_direct)
    for doc in extra_docs_junction:
        if str(doc.document_id) not in seen_ids:
            extra_docs.append(doc)
            seen_ids.add(str(doc.document_id))

    # Merge these extra docs into topic_dict['pdfs'] if not already present
    for doc in extra_docs:
        doc_id_str = str(doc.document_id)
        if not any(str(p['id']) == doc_id_str for p in topic_dict['pdfs']):
            # Fetch sections for this extra doc
            doc_sections = await db.document_sections.find_many(
                where={"document_id": doc_id_str},
                order={"section_number": "asc"}
            )
            
            topic_dict['pdfs'].append({
                "id": doc_id_str,
                "filename": doc.title,
                "url": f"/api/pdfs/download/{doc_id_str}{Path(doc.file_path).suffix if doc.file_path else '.pdf'}",
                "source_type": doc.source_type,
                "pages": 0,
                "sections": [s.model_dump() for s in doc_sections]
            })

    # 6. Prepare course dict and fix course ID if needed
    course_dict = course.model_dump()
    if session_ids and session_ids[0] != course.id:
        course_dict['id'] = session_ids[0]

    # 7. Calculate stats
    topics_covered = len([t for t in course.topics if t.progress == "completed"])
    
    return {
        "course": course_dict,
        "topic": topic_dict,
        "cycle": {
            "id": f"cycle-{course_dict['id']}",
            "topicsCovered": topics_covered,
            "totalTopics": len(course_dict.get('topics', [])),
            "readyForTest": topics_covered >= 2
        }
    }

@router.post("/progress")
async def update_progress(data: ProgressUpdate, db: Prisma = Depends(get_db)):
    course = await get_or_create_course(data.courseSlug, db)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    topic = await db.topic.find_first(
        where={"name": data.topicSlug, "course_id": course.id}
    )
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    
    await db.topic.update(
        where={"id": topic.id},
        data={"progress": data.progress}
    )
    
    # Update course progress
    all_topics = await db.topic.find_many(where={"course_id": course.id})
    completed = len([t for t in all_topics if t.progress == "completed"])
    total = len(all_topics)
    new_progress = int((completed / total) * 100) if total > 0 else 0
    
    updated_course = await db.course.update(
        where={"id": course.id},
        data={"progress": new_progress},
        include={"topics": True}
    )
    return updated_course

@router.post("/notes")
async def add_note(data: NoteCreate, db: Prisma = Depends(get_db)):
    course = await get_or_create_course(data.courseSlug, db)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    topic = await db.topic.find_first(
        where={"name": data.topicSlug, "course_id": course.id}
    )
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    
class TestGenerateRequest(BaseModel):
    courseSlug: str
    topicSlug: str

class TestSubmitRequest(BaseModel):
    testId: str
    answers: List[int]

@router.post("/test/generate")
async def generate_test(data: TestGenerateRequest, db: Prisma = Depends(get_db)):
    # Mocking for now - in reality would call question-service
    return {
        "id": f"test-{data.topicSlug}-{int(datetime.now().timestamp())}",
        "questions": [
            {
                "id": "q1",
                "question": "What is the capital of France?",
                "options": ["Berlin", "Madrid", "Paris", "Lisbon"],
                "correctIndex": 2,
            },
            {
                "id": "q2",
                "question": "Who wrote 'Hamlet'?",
                "options": ["Tolstoy", "Shakespeare", "Hemingway", "Fitzgerald"],
                "correctIndex": 1,
            }
        ]
    }

@router.post("/test/submit")
async def submit_test(data: TestSubmitRequest, db: Prisma = Depends(get_db)):
    # Mocking for now
    score = len([ans for ans in data.answers if ans == 2]) # Assuming 2 is always correct for mock
    return {
        "score": score,
        "feedback": {
            "wrongs": []
        },
        "aids": [
            {"id": "aid-1", "type": "flashcard", "content": {"cards": [{"front": "Paris", "back": "Capital of France"}]}}
        ]
    }

@router.get("/courses/{course_id}/aids")
async def get_course_aids(course_id: str, db: Prisma = Depends(get_db)):
    # Mocking for now
    return [
        { "id": "aid-fc1", "type": "flashcard", "title": "Mock Flashcards", "count": 10, "href": f"/revise/flashcards/{course_id}", "preview": "..." }
    ]
