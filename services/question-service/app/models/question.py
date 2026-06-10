from sqlalchemy import Column, String, Integer, DateTime, Boolean, Numeric, Text, ARRAY, ForeignKey
from sqlalchemy.dialects.postgresql import UUID as PGUUID, JSONB
from sqlalchemy.sql import func
from app.database import Base
import uuid

class Question(Base):
    __tablename__ = "questions"
    
    question_id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    learning_session_id = Column(PGUUID(as_uuid=True), ForeignKey('learning_sessions.learning_session_id'), nullable=True)
    document_id = Column(PGUUID(as_uuid=True), ForeignKey('documents.document_id'), nullable=True)
    course_cohort_id = Column(PGUUID(as_uuid=True), ForeignKey('course_cohorts.course_cohort_id'), nullable=True)
    session_knowledge_unit_id = Column(PGUUID(as_uuid=True), ForeignKey('learning_session_knowledge_units.sku_id'))
    question_text = Column(Text, nullable=False)
    question_type = Column(String(50), nullable=False)
    difficulty_level = Column(String(20))
    options = Column(JSONB)
    correct_answer = Column(Text)
    explanation = Column(Text)
    concept_tags = Column(ARRAY(Text))
    ai_generated = Column(Boolean, default=True)
    times_used = Column(Integer, default=0)
    average_score = Column(Numeric(5, 2))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"
    
    attempt_id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(PGUUID(as_uuid=True), ForeignKey('users.user_id'), nullable=False)
    learning_session_id = Column(PGUUID(as_uuid=True), ForeignKey('learning_sessions.learning_session_id'))
    course_cohort_id = Column(PGUUID(as_uuid=True), ForeignKey('course_cohorts.course_cohort_id'))
    quiz_type = Column(String(50))
    start_time = Column(DateTime(timezone=True), server_default=func.now())
    end_time = Column(DateTime(timezone=True))
    score_percentage = Column(Numeric(5, 2))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class UserAnswer(Base):
    __tablename__ = "user_answers"
    
    answer_id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    attempt_id = Column(PGUUID(as_uuid=True), ForeignKey('quiz_attempts.attempt_id'), nullable=False)
    question_id = Column(PGUUID(as_uuid=True), ForeignKey('questions.question_id'))
    user_answer = Column(Text)
    is_correct = Column(Boolean)
    time_taken_seconds = Column(Integer)
    answered_at = Column(DateTime(timezone=True), server_default=func.now())
