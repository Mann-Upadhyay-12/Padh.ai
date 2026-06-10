from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List, Dict, Any
from uuid import UUID
from enum import Enum

class QuestionType(str, Enum):
    MULTIPLE_CHOICE = "multiple_choice"
    TRUE_FALSE = "true_false"
    SHORT_ANSWER = "short_answer"
    FILL_BLANK = "fill_blank"

class DifficultyLevel(str, Enum):
    EASY = "easy"
    MEDIUM = "medium"
    HARD = "hard"

class QuestionBase(BaseModel):
    question_text: str
    question_type: QuestionType
    difficulty_level: Optional[DifficultyLevel] = DifficultyLevel.MEDIUM
    options: Optional[Dict[str, str]] = None
    correct_answer: str
    explanation: Optional[str] = None
    concept_tags: Optional[List[str]] = []

class QuestionCreate(QuestionBase):
    session_id: Optional[UUID] = None
    document_id: Optional[UUID] = None
    batch_id: Optional[UUID] = None
    session_knowledge_unit_id: Optional[UUID] = None
    ai_generated: bool = True

class QuestionResponse(QuestionBase):
    question_id: UUID
    session_id: Optional[UUID]
    document_id: Optional[UUID]
    batch_id: Optional[UUID]
    session_knowledge_unit_id: Optional[UUID]
    ai_generated: bool
    times_used: int
    average_score: Optional[float]
    created_at: datetime
    
    class Config:
        from_attributes = True

class QuestionAvailabilityCheck(BaseModel):
    section_id: UUID
    has_questions: bool
    question_count: int
    needs_generation: bool
    generation_in_progress: bool = False

class AIQuestionGenerationRequest(BaseModel):
    session_id: UUID
    user_id: UUID
    document_id: UUID
    section_id: UUID
    section_content: str
    num_questions: int = 5
    difficulty_levels: List[DifficultyLevel] = [
        DifficultyLevel.EASY,
        DifficultyLevel.MEDIUM,
        DifficultyLevel.HARD
    ]

class AIQuestionInputRequest(BaseModel):
    user_id: str
    document_id: str
    section_ids: Optional[List[str]] = None
    count: int = 5
    difficulty_target: float = 0.7
    teacher_instructions: Optional[str] = None

class AIQuestionInputResponse(BaseModel):
    source_material: str
    config: Dict[str, Any]

class AIAnswerGradingInputRequest(BaseModel):
    user_id: str
    question_id: str
    student_answer: str

class AIAnswerGradingInputResponse(BaseModel):
    question: str
    marking_scheme: str
    student_answer: str
    user_details: str = Field(..., alias="user details")

    model_config = {
        "populate_by_name": True
    }

class AINoteInputRequest(BaseModel):
    user_id: str
    document_id: str
    section_ids: Optional[List[str]] = None

class AINoteInputResponse(BaseModel):
    raw_content: str
    preferences: str

class AITutorChatInputRequest(BaseModel):
    user_id: str
    session_id: str
    user_query: str
    document_id: Optional[str] = None
    limit_history: int = 6

class AITutorChatInputResponse(BaseModel):
    user_query: str
    context: Dict[str, Any]

class QuestionGenerationStatus(BaseModel):
    request_id: UUID
    status: str                                                  
    progress: int         
    questions_generated: int
    total_questions: int
    error_message: Optional[str] = None
