from pydantic import BaseModel, Field, field_validator
from typing import Optional, List, Dict, Any, Union

# 1. Note Generation
class NoteGenerationRequest(BaseModel):
    raw_content: str
    preferences: Dict[str, str] = Field(default_factory=lambda: {"detail_level": "m", "tone": "f", "flags": "ic"})
    custom_prompt: Optional[str] = None

class NoteGenerationResponse(BaseModel):
    markdown_content: str = Field(..., description="The generated Markdown notes")

# 2. Dynamic Question Generation
class QuestionConfig(BaseModel):
    count: int = 5
    difficulty_target: float = 0.7
    student_mastery: Dict[str, float] = Field(default_factory=dict)
    teacher_instructions: Optional[str] = None

class QuestionRequest(BaseModel):
    source_material: str
    config: QuestionConfig
    source_context: Optional[str] = None

class QuestionItem(BaseModel):
    type: str = Field(..., description="objective or subjective")
    question: str
    options: Optional[List[str]] = None
    correct_index: Optional[int] = None
    explanation: Optional[str] = None
    marking_criteria: Optional[Union[str, List[str]]] = None

    @field_validator("marking_criteria", mode="before")
    @classmethod
    def coerce_marking_criteria(cls, v):
        if isinstance(v, list):
            return "\n".join(str(item) for item in v)
        return v

class QuestionsResponse(BaseModel):
    questions: List[QuestionItem]


# 3. Subjective Answer Grading
class EvaluateAnswerRequest(BaseModel):
    question: str
    marking_scheme: str
    student_answer: str
    user_details: Optional[str] = None

class EvaluatorFeedback(BaseModel):
    score_percentage: float = Field(..., ge=0, le=100)
    feedback: str
    missing_points: List[str]

# 4. Context-Aware Tutor Chat
class ChatContext(BaseModel):
    document_segments: List[str] = Field(default_factory=list)
    chat_history: List[Dict[str, str]] = Field(default_factory=list)
    # Support frontend-specific fields
    document_id: Optional[str] = None
    session_id: Optional[str] = None
    active_section_id: Optional[str] = None

class TutorChatRequest(BaseModel):
    user_query: str
    context: Optional[ChatContext] = Field(default_factory=lambda: ChatContext())

class Citation(BaseModel):
    segment_index: int
    relevant_quote: str

class TutorChatResponse(BaseModel):
    answer: str
    citations: List[Citation] = Field(default_factory=list)
    suggested_follow_ups: List[str] = Field(default_factory=list)

# 5. Universal Library Search
class TopSegment(BaseModel):
    doc_name: str
    text: str

class LibrarySearchRequest(BaseModel):
    user_query: str
    top_segments: List[TopSegment]

class LibrarySearchResponse(BaseModel):
    unified_answer: str
    source_map: List[str]

# 6. Video Lecture Chaptering
class Chapter(BaseModel):
    timestamp: str
    title: str
    summary: str

class VideoChapterRequest(BaseModel):
    full_transcript: str

class VideoChapterResponse(BaseModel):
    chapters: List[Chapter]

# 7. Anti-Scroller "Attention Checks"
class AttentionCheckRequest(BaseModel):
    skipped_content: str
    student_level: float = 0.5
    last_topic: Optional[str] = None

class AttentionCheckResponse(BaseModel):
    check_question: str
    expected_answer: str

# 8. The "What Next?" Engine
class WhatNextRequest(BaseModel):
    course_mastery: Dict[str, float]
    available_topics: List[str]

class WhatNextResponse(BaseModel):
    recommendation: str
    reason: str

# 9. Semantic Flashcard Checker
class FlashcardCheckRequest(BaseModel):
    student_typed_answer: str
    actual_answer: str

class FlashcardCheckResponse(BaseModel):
    is_correct: bool
    accuracy_score: float
    feedback: str

# 10. Document Indexing
class SectionStructure(BaseModel):
    section_title: str
    content_snippet: str
    page_number: int

class DocIndexRequest(BaseModel):
    document_title: str
    source_type: str
    structure: List[SectionStructure]
    subject_context: Optional[str] = None

class MappedConcept(BaseModel):
    concept: str
    related_sections: List[str]
    importance: str

class DocIndexResponse(BaseModel):
    global_summary: str
    mapped_concepts: List[MappedConcept]
    suggested_tags: List[str]

# 11. Flashcard Generation
class FlashcardsGenRequest(BaseModel):
    topic: str
    count: int = 5
    source_context: Optional[str] = None

class FlashcardGenItem(BaseModel):
    front: str
    back: str

class FlashcardsGenResponse(BaseModel):
    cards: List[FlashcardGenItem]

# 12. Mind Map Generation
class MindMapGenRequest(BaseModel):
    topic: str
    source_context: Optional[str] = None

class MindMapNode(BaseModel):
    id: str
    text: str
    x: float
    y: float
    parentId: Optional[str] = None
    description: Optional[str] = None

class MindMapGenResponse(BaseModel):
    nodes: List[MindMapNode]
