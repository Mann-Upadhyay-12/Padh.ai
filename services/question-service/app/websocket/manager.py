from fastapi import WebSocket
from typing import Dict, Set
import json
import logging
from uuid import UUID

logger = logging.getLogger(__name__)

class ConnectionManager:
                                                             
    
    def __init__(self):
                                                     
        self.active_connections: Dict[UUID, Set[WebSocket]] = {}
    
    async def connect(self, websocket: WebSocket, user_id: UUID):
                                                            
        await websocket.accept()
        
        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()
        
        self.active_connections[user_id].add(websocket)
        logger.info(f"WebSocket connected for user {user_id}")
    
    def disconnect(self, websocket: WebSocket, user_id: UUID):
                                           
        if user_id in self.active_connections:
            self.active_connections[user_id].discard(websocket)
            
                                             
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
        
        logger.info(f"WebSocket disconnected for user {user_id}")
    
    async def send_personal_message(self, message: dict, user_id: UUID):
                                                                 
        if user_id in self.active_connections:
            disconnected = set()
            
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    logger.error(f"Error sending message to user {user_id}: {str(e)}")
                    disconnected.add(connection)
            
                                               
            for connection in disconnected:
                self.active_connections[user_id].discard(connection)
    
    async def broadcast_to_session(self, message: dict, session_id: UUID):
                                                         
                                                                    
                                                     
        pass
    
    async def notify_questions_available(
        self,
        user_id: UUID,
        section_id: UUID,
        question_count: int
    ):
                                                                
        message = {
            "type": "questions_available",
            "data": {
                "section_id": str(section_id),
                "question_count": question_count,
                "message": f"{question_count} questions are ready!"
            }
        }
        await self.send_personal_message(message, user_id)
    
    async def notify_generation_started(
        self,
        user_id: UUID,
        section_id: UUID,
        estimated_time: int
    ):
                                                              
        message = {
            "type": "generation_started",
            "data": {
                "section_id": str(section_id),
                "estimated_time": estimated_time,
                "message": "Generating questions..."
            }
        }
        await self.send_personal_message(message, user_id)
    
    async def notify_generation_progress(
        self,
        user_id: UUID,
        section_id: UUID,
        progress: int,
        questions_generated: int
    ):
                                                   
        message = {
            "type": "generation_progress",
            "data": {
                "section_id": str(section_id),
                "progress": progress,
                "questions_generated": questions_generated
            }
        }
        await self.send_personal_message(message, user_id)
    
    async def notify_generation_completed(
        self,
        user_id: UUID,
        section_id: UUID,
        question_count: int
    ):
                                                     
        message = {
            "type": "generation_completed",
            "data": {
                "section_id": str(section_id),
                "question_count": question_count,
                "message": f"Generated {question_count} questions!"
            }
        }
        await self.send_personal_message(message, user_id)

                    
manager = ConnectionManager()
