import asyncio
import json
import logging
from typing import Callable
import aio_pika
from aio_pika import Message, DeliveryMode
from prisma import Prisma

from app.config import get_settings
from app.database import db
from app.services.question_checker import QuestionChecker
from app.websocket.manager import manager
from app.messaging.publisher import message_publisher

logger = logging.getLogger(__name__)
settings = get_settings()

class MessageConsumer:
    """Consumes events from RabbitMQ"""
    
    def __init__(self):
        self.connection = None
        self.channel = None
        self.queue = None
    
    async def connect(self):
        """Connect to RabbitMQ"""
        try:
            self.connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
            self.channel = await self.connection.channel()
            
            # Set QoS
            await self.channel.set_qos(prefetch_count=10)
            
            # Declare exchange
            exchange = await self.channel.declare_exchange(
                "padhai_events",
                aio_pika.ExchangeType.TOPIC,
                durable=True
            )
            
            # Declare queue
            self.queue = await self.channel.declare_queue(
                "question_service_queue",
                durable=True
            )
            
            # Bind queue to exchange with routing keys
            await self.queue.bind(exchange, routing_key="section.changed")
            
            logger.info("✓ Connected to RabbitMQ and listening for section.changed events")
            
        except Exception as e:
            logger.error(f"Failed to connect to RabbitMQ: {str(e)}")
            raise
    
    async def start_consuming(self):
        """Start consuming messages"""
        if not self.queue:
            await self.connect()
        
        async with self.queue.iterator() as queue_iter:
            async for message in queue_iter:
                async with message.process():
                    await self.handle_message(message)
    
    async def handle_message(self, message: aio_pika.IncomingMessage):
        """Handle incoming message"""
        try:
            body = json.loads(message.body.decode())
            event_type = body.get('event_type')
            data = body.get('data', {})
            
            logger.info(f"Received event: {event_type}")
            
            if event_type == "section.changed":
                await self.handle_section_changed(data)
            
        except Exception as e:
            logger.error(f"Error handling message: {str(e)}")
    
    async def handle_section_changed(self, data: dict):
        """
        CRITICAL: Handle section changed event
        This is where we check for questions and trigger generation
        """
        from uuid import UUID
        
        session_id = UUID(data['session_id'])
        user_id = UUID(data['user_id'])
        document_id = UUID(data['document_id'])
        section_id = UUID(data['section_id'])
        
        logger.info(f"🔍 Checking questions for section {section_id}")
        
        # Ensure Prisma is connected
        if not db.is_connected():
            await db.connect()
            
        # Check if questions exist
        check_result = await QuestionChecker.check_questions_for_section(db, section_id)
        
        if check_result['has_questions']:
            # Questions exist - notify user
            logger.info(f"✓ Found {check_result['question_count']} questions for section {section_id}")
            
            await manager.notify_questions_available(
                user_id=user_id,
                section_id=section_id,
                question_count=check_result['question_count']
            )
            
        else:
            # No questions - trigger AI generation
            logger.info(f"⚠️  No questions found for section {section_id}, triggering generation")
            
            # Notify user that generation is starting
            await manager.notify_generation_started(
                user_id=user_id,
                section_id=section_id,
                estimated_time=30
            )
            
            # Get section content
            section_content = await self.get_section_content(db, section_id)
            
            if section_content:
                # Publish AI generation request
                await message_publisher.publish_ai_generation_request({
                    'session_id': str(session_id),
                    'user_id': str(user_id),
                    'document_id': str(document_id),
                    'section_id': str(section_id),
                    'section_content': section_content,
                    'num_questions': settings.MIN_QUESTIONS_PER_SECTION
                })
                
                logger.info(f"✓ Published AI generation request for section {section_id}")
    
    async def get_section_content(self, db: Prisma, section_id) -> str:
        """Get section content from database"""
        
        row = await db.document_sections.find_unique(where={"section_id": str(section_id)})
        return row.content_text if row else ""
    
    async def disconnect(self):
        """Close connection"""
        if self.connection and not self.connection.is_closed:
            await self.connection.close()
            logger.info("Disconnected from RabbitMQ")

# Singleton instance
message_consumer = MessageConsumer()
