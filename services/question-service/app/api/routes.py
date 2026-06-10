from fastapi import APIRouter, Depends, HTTPException, status, WebSocket, WebSocketDisconnect
from prisma import Prisma
from typing import List
from uuid import UUID

from app.database import get_db
from app.schemas.question import (
    QuestionCreate, QuestionResponse, QuestionAvailabilityCheck,
    AIQuestionInputRequest, AIQuestionInputResponse,
    AIAnswerGradingInputRequest, AIAnswerGradingInputResponse,
    AINoteInputRequest, AINoteInputResponse,
    AITutorChatInputRequest, AITutorChatInputResponse
)
from app.services.question_service import QuestionService
from app.services.question_checker import QuestionChecker
from app.services.ai_input_generator import AIInputGenerator
from app.websocket.manager import manager

router = APIRouter()

                                                              

@router.post("/ai/input/questions", response_model=AIQuestionInputResponse)
async def get_ai_question_input(
    data: AIQuestionInputRequest,
    db: Prisma = Depends(get_db)
):
\
\
       
    try:
        input_data = await AIInputGenerator.generate_question_generation_input(
            db, 
            data.user_id, 
            data.document_id, 
            data.section_ids, 
            data.count, 
            data.difficulty_target, 
            data.teacher_instructions
        )
        return input_data
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate question input: {str(e)}"
        )

@router.post("/ai/input/grading", response_model=AIAnswerGradingInputResponse)
async def get_ai_grading_input(
    data: AIAnswerGradingInputRequest,
    db: Prisma = Depends(get_db)
):
\
\
       
    try:
        input_data = await AIInputGenerator.generate_answer_grading_input(
            db, 
            data.user_id, 
            data.question_id, 
            data.student_answer
        )
        return input_data
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(ve)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate grading input: {str(e)}"
        )

@router.post("/ai/input/notes", response_model=AINoteInputResponse)
async def get_ai_note_input(
    data: AINoteInputRequest,
    db: Prisma = Depends(get_db)
):
\
\
       
    try:
        input_data = await AIInputGenerator.generate_note_generation_input(
            db, 
            data.user_id, 
            data.document_id, 
            data.section_ids
        )
        return input_data
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate note input: {str(e)}"
        )

@router.post("/ai/input/chat", response_model=AITutorChatInputResponse)
async def get_ai_chat_input(
    data: AITutorChatInputRequest,
    db: Prisma = Depends(get_db)
):
\
\
       
    try:
        input_data = await AIInputGenerator.generate_tutor_chat_input(
            db, 
            data.user_id, 
            data.user_query, 
            data.session_id, 
            data.document_id, 
            data.limit_history
        )
        return input_data
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate chat input: {str(e)}"
        )

                                                              

@router.post("/questions", response_model=QuestionResponse, status_code=status.HTTP_201_CREATED)
async def create_question(
    question_data: QuestionCreate,
    db: Prisma = Depends(get_db)
):
                               
    question = await QuestionService.create_question(db, question_data)
    return question

@router.post("/questions/batch", response_model=List[QuestionResponse], status_code=status.HTTP_201_CREATED)
async def create_questions_batch(
    questions_data: List[QuestionCreate],
    db: Prisma = Depends(get_db)
):
                                            
    questions = await QuestionService.create_questions_batch(db, questions_data)
    return questions

@router.get("/questions/{question_id}", response_model=QuestionResponse)
async def get_question(
    question_id: UUID,
    db: Prisma = Depends(get_db)
):
                              
    question = await QuestionService.get_question(db, question_id)
    
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )
    
    return question

@router.get("/sessions/{session_id}/questions", response_model=List[QuestionResponse])
async def get_session_questions(
    session_id: UUID,
    db: Prisma = Depends(get_db)
):
                                                  
    questions = await QuestionService.get_questions_for_session(db, session_id)
    return questions

@router.get("/documents/{document_id}/questions", response_model=List[QuestionResponse])
async def get_document_questions(
    document_id: UUID,
    limit: int = 10,
    db: Prisma = Depends(get_db)
):
                                                               
    questions = await QuestionService.get_questions_for_document(db, document_id, limit)
    return questions

@router.get("/sections/{section_id}/check", response_model=QuestionAvailabilityCheck)
async def check_questions_for_section(
    section_id: UUID,
    db: Prisma = Depends(get_db)
):
                                                
    
    result = await QuestionChecker.check_questions_for_section(db, section_id)
    
    return QuestionAvailabilityCheck(
        section_id=section_id,
        has_questions=result['has_questions'],
        question_count=result['question_count'],
        needs_generation=result['needs_generation']
    )

@router.get("/sections/{section_id}/questions", response_model=List[QuestionResponse])
async def get_questions_for_section(
    section_id: UUID,
    limit: int = None,
    db: Prisma = Depends(get_db)
):
                                              
    
    questions = await QuestionChecker.get_questions_for_section(db, section_id, limit)
    return questions

@router.post("/questions/{question_id}/use")
async def mark_question_used(
    question_id: UUID,
    db: Prisma = Depends(get_db)
):
                                                           
    
    await QuestionService.increment_question_usage(db, question_id)
    return {"success": True}

@router.get("/questions/{question_id}/marking-scheme")
async def get_marking_scheme(
    question_id: UUID,
    db: Prisma = Depends(get_db)
):
                                                                   
    scheme = await QuestionService.get_marking_scheme(db, question_id)
    if not scheme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Marking scheme not found for this question"
        )
    return scheme

                                                              

@router.websocket("/ws/{user_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    user_id: UUID
):
\
\
\
       
    
    await manager.connect(websocket, user_id)
    
    try:
        while True:
                                                                
            data = await websocket.receive_text()
            
                              
            if data == "ping":
                await websocket.send_text("pong")
    
    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)
    
    except Exception as e:
        logger.error(f"WebSocket error for user {user_id}: {str(e)}")
        manager.disconnect(websocket, user_id)
