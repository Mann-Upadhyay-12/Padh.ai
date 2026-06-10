from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime
from typing import Optional, List
from uuid import UUID
import logging

from app.models.activity import LearningSessionActivityLog
from app.schemas.session import SessionActivityCreate
from app.messaging.publisher import message_publisher

logger = logging.getLogger(__name__)

class ActivityService:
    
    @staticmethod
    async def log_activity(
        db: AsyncSession,
        activity_data: SessionActivityCreate
    ) -> LearningSessionActivityLog:
                                                                        
        
        activity = LearningSessionActivityLog(
            learning_session_id=activity_data.learning_session_id,
            user_id=activity_data.user_id,
            activity_type=activity_data.activity_type,
            details=activity_data.details,
            timestamp=datetime.utcnow()
        )
        
        db.add(activity)
        await db.commit()
        await db.refresh(activity)
        
                                
        await message_publisher.publish_activity_logged({
            'activity_id': str(activity.activity_id),
            'learning_session_id': str(activity.learning_session_id),
            'user_id': str(activity.user_id),
            'activity_type': activity.activity_type,
            'timestamp': activity.timestamp.isoformat(),
            'metadata': activity.details
        })
        
        return activity
    
    @staticmethod
    async def get_session_activities(
        db: AsyncSession,
        learning_session_id: UUID,
        limit: int = 50
    ) -> List[LearningSessionActivityLog]:
                                                             
        
        result = await db.execute(
            select(LearningSessionActivityLog)
            .where(LearningSessionActivityLog.learning_session_id == learning_session_id)
            .order_by(LearningSessionActivityLog.timestamp.desc())
            .limit(limit)
        )
        
        return result.scalars().all()
    
    @staticmethod
    async def log_section_view(
        db: AsyncSession,
        learning_session_id: UUID,
        user_id: UUID,
        document_id: UUID,
        section_id: UUID,
        previous_section_id: Optional[UUID] = None
    ):
                                                                        
        
                          
        activity_data = SessionActivityCreate(
            learning_session_id=learning_session_id,
            user_id=user_id,
            activity_type="section_view",
            details={
                'document_id': str(document_id),
                'section_id': str(section_id),
                'previous_section_id': str(previous_section_id) if previous_section_id else None
            }
        )
        
        await ActivityService.log_activity(db, activity_data)
        
                                                                         
        await message_publisher.publish_section_changed({
            'learning_session_id': str(learning_session_id),
            'user_id': str(user_id),
            'document_id': str(document_id),
            'section_id': str(section_id),
            'previous_section_id': str(previous_section_id) if previous_section_id else None,
            'timestamp': datetime.utcnow().isoformat()
        })
        
        logger.info(f"Section changed: user {user_id} moved to section {section_id}")
