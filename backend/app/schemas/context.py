from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class ContextData(BaseModel):
    url: str = Field(..., description="The current URL of the user's screen")
    course_id: Optional[str] = None
    course_name: Optional[str] = None
    topic: Optional[str] = None
    progress: Optional[float] = None
    page_content: Optional[str] = Field(None, description="The textual content visible on the screen")
    metadata: Dict[str, Any] = Field(default_factory=dict)

class AssistRequest(BaseModel):
    context: ContextData
    user_message: Optional[str] = None

class AgentResponse(BaseModel):
    agent_name: str
    message: str
    thinking: Optional[str] = Field(None, description="The agent's internal reasoning process")
    suggestions: List[str] = Field(default_factory=list)

class AssistResponse(BaseModel):
    academic_assistant: AgentResponse
    study_strategist: AgentResponse
    resource_finder: AgentResponse
