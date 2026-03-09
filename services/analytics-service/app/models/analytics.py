from sqlalchemy import Column, String, Integer, DateTime, Text, Numeric, Boolean, UUID
from sqlalchemy.sql import func
from app.database import Base
import uuid

class AnalyticsJob(Base):
    __tablename__ = "analytics_jobs"
    
    job_id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_name = Column(String(100), nullable=False)
    job_type = Column(String(50), nullable=False)
    started_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    completed_at = Column(DateTime(timezone=True))
    status = Column(String(20), default='running')
    error_message = Column(Text)
    rows_affected = Column(Integer)
    execution_time_ms = Column(Integer)

class SystemMetrics(Base):
    __tablename__ = "analytics_system_metrics"
    
    metric_date = Column(DateTime, primary_key=True)
    total_users = Column(Integer)
    active_users_today = Column(Integer)
    new_users_today = Column(Integer)
    total_sessions = Column(Integer)
    avg_session_duration = Column(Numeric(10, 2))
    total_documents_processed = Column(Integer)
    total_questions_generated = Column(Integer)
    total_notes_created = Column(Integer)
    avg_quiz_score = Column(Numeric(5, 2))
    peak_concurrent_users = Column(Integer)
    api_calls_count = Column(Integer)
    error_rate = Column(Numeric(5, 4))
    computed_at = Column(DateTime(timezone=True), server_default=func.now())
