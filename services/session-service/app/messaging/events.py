from pydantic import BaseModel
from datetime import datetime
from typing import Optional, Dict, Any
from uuid import UUID
from enum import Enum

class EventType(str, Enum):
    SESSION_STARTED = "session.started"
    SESSION_ENDED = "session.ended"
    SECTION_CHANGED = "section.changed"
    ACTIVITY_LOGGED = "activity.logged"
    DOCUMENT_ADDED = "document.added"

class BaseEvent(BaseModel):
    event_type: EventType
    timestamp: datetime
    service: str = "session-service"
    data: Dict[str, Any]

class SessionStartedEvent(BaseModel):
    session_id: UUID
    user_id: UUID
    start_time: datetime
    session_type: Optional[str] = None

class SessionEndedEvent(BaseModel):
    session_id: UUID
    user_id: UUID
    end_time: datetime
    duration_minutes: int
    focus_score: Optional[float] = None

class SectionChangedEvent(BaseModel):
    """Published when user navigates to a new section"""
    session_id: UUID
    user_id: UUID
    document_id: UUID
    section_id: UUID
    previous_section_id: Optional[UUID] = None
    timestamp: datetime

class ActivityLoggedEvent(BaseModel):
    session_id: UUID
    user_id: UUID
    activity_type: str
    timestamp: datetime
    metadata: Optional[Dict[str, Any]] = None
