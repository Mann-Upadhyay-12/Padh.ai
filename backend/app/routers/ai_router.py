from fastapi import APIRouter, HTTPException
from typing import Dict, Any

from app.schemas.ai_schemas import (
    NoteGenerationRequest, NoteGenerationResponse,
    QuestionRequest, QuestionsResponse,
    EvaluateAnswerRequest, EvaluatorFeedback,
    TutorChatRequest, TutorChatResponse,
    LibrarySearchRequest, LibrarySearchResponse,
    VideoChapterRequest, VideoChapterResponse,
    AttentionCheckRequest, AttentionCheckResponse,
    WhatNextRequest, WhatNextResponse,
    FlashcardCheckRequest, FlashcardCheckResponse,
    DocIndexRequest, DocIndexResponse
)

from app.services.notes_service import NotesService
from app.services.question_service import QuestionService
from app.services.evaluator_service import EvaluatorService
from app.services.rag_service import RAGService
from app.services.library_search_service import LibrarySearchService
from app.services.video_service import VideoService
from app.services.attention_service import AttentionService
from app.services.recommendation_service import RecommendationService
from app.services.flashcard_service import FlashcardService
from app.services.indexing_service import IndexingService

router = APIRouter(prefix="/api/v1/ai", tags=["Core AI Services"])

services = {
    "notes": NotesService(),
    "questions": QuestionService(),
    "evaluator": EvaluatorService(),
    "rag": RAGService(),
    "library": LibrarySearchService(),
    "video": VideoService(),
    "attention": AttentionService(),
    "recommend": RecommendationService(),
    "flashcard": FlashcardService(),
    "indexing": IndexingService(),
}

@router.post("/generate-notes", response_model=NoteGenerationResponse)
async def map_generate_notes(request: NoteGenerationRequest):
    return services["notes"].generate_notes(request)

@router.post("/generate-questions", response_model=QuestionsResponse)
async def map_generate_questions(request: QuestionRequest):
    return services["questions"].generate_questions(request)

@router.post("/evaluate-answer", response_model=EvaluatorFeedback)
async def map_evaluate_answer(request: EvaluateAnswerRequest):
    return services["evaluator"].evaluate(request)

@router.post("/chat", response_model=TutorChatResponse)
async def map_chat(request: TutorChatRequest):
    return services["rag"].chat(request)

@router.post("/library-search", response_model=LibrarySearchResponse)
async def map_library_search(request: LibrarySearchRequest):
    return services["library"].cross_doc_search(request)

@router.post("/video-chapters", response_model=VideoChapterResponse)
async def map_video_chapters(request: VideoChapterRequest):
    return services["video"].generate_chapters(request)

@router.post("/attention-check", response_model=AttentionCheckResponse)
async def map_attention_check(request: AttentionCheckRequest):
    return services["attention"].generate_check(request)

@router.post("/recommendation", response_model=WhatNextResponse)
async def map_recommendation(request: WhatNextRequest):
    return services["recommend"].get_recommendation(request)

@router.post("/verify-flashcard", response_model=FlashcardCheckResponse)
async def map_verify_flashcard(request: FlashcardCheckRequest):
    return services["flashcard"].verify_flashcard(request)

@router.post("/index-document", response_model=DocIndexResponse)
async def map_index_document(request: DocIndexRequest):
    return services["indexing"].index_document(request)
