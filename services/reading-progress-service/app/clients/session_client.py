import httpx
import logging
from typing import Optional
from uuid import UUID
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

class SessionClient:
    """HTTP client to communicate with Session Service"""
    
    def __init__(self):
        self.base_url = settings.SESSION_SERVICE_URL
        self.timeout = httpx.Timeout(10.0, connect=5.0)
    
    async def notify_section_view(
        self,
        session_id: UUID,
        user_id: UUID,
        document_id: UUID,
        section_id: UUID,
        previous_section_id: Optional[UUID] = None
    ) -> bool:
        """
        Notify session service about section view
        This triggers the event that checks for questions
        """
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(
                    f"{self.base_url}/api/v1/sessions/activities/section-view",
                    params={
                        "session_id": str(session_id),
                        "user_id": str(user_id),
                        "document_id": str(document_id),
                        "section_id": str(section_id),
                        "previous_section_id": str(previous_section_id) if previous_section_id else None
                    }
                )
                response.raise_for_status()
                
                logger.info(f"Notified session service: section {section_id} for user {user_id}")
                return True
                
        except httpx.HTTPError as e:
            logger.error(f"Failed to notify session service: {str(e)}")
            return False
    
    async def get_active_session(self, user_id: UUID) -> Optional[dict]:
        """Get user's active session"""
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(
                    f"{self.base_url}/api/v1/sessions/users/{user_id}/sessions/active"
                )
                
                if response.status_code == 404:
                    return None
                
                response.raise_for_status()
                return response.json()
                
        except httpx.HTTPError as e:
            logger.error(f"Failed to get active session: {str(e)}")
            return None
    
    async def create_session(self, user_id: UUID, session_type: str = "study") -> Optional[dict]:
        """Create a new session for user"""
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(
                    f"{self.base_url}/api/v1/sessions/sessions",
                    json={
                        "user_id": str(user_id),
                        "session_type": session_type,
                        "is_public": False
                    }
                )
                response.raise_for_status()
                
                logger.info(f"Created session for user {user_id}")
                return response.json()
                
        except httpx.HTTPError as e:
            logger.error(f"Failed to create session: {str(e)}")
            return None

# Singleton instance
session_client = SessionClient()
