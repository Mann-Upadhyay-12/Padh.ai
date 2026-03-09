import json
import logging
from typing import Optional
import aio_pika
from aio_pika import Message, DeliveryMode
from app.config import get_settings
from app.messaging.events import BaseEvent, EventType

logger = logging.getLogger(__name__)
settings = get_settings()

class MessagePublisher:
    def __init__(self):
        self.connection: Optional[aio_pika.Connection] = None
        self.channel: Optional[aio_pika.Channel] = None
        self.exchange: Optional[aio_pika.Exchange] = None
    
    async def connect(self):
        """Establish connection to RabbitMQ"""
        try:
            self.connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
            self.channel = await self.connection.channel()
            
            # Declare exchange
            self.exchange = await self.channel.declare_exchange(
                "padhai_events",
                aio_pika.ExchangeType.TOPIC,
                durable=True
            )
            
            logger.info("Connected to RabbitMQ")
        except Exception as e:
            logger.error(f"Failed to connect to RabbitMQ: {str(e)}")
            raise
    
    async def disconnect(self):
        """Close RabbitMQ connection"""
        if self.connection and not self.connection.is_closed:
            await self.connection.close()
            logger.info("Disconnected from RabbitMQ")
    
    async def publish_event(self, event: BaseEvent, routing_key: str):
        """Publish an event to the message queue"""
        if not self.exchange:
            logger.warning("Exchange not initialized, attempting to connect...")
            await self.connect()
        
        try:
            message = Message(
                body=event.model_dump_json().encode(),
                delivery_mode=DeliveryMode.PERSISTENT,
                content_type="application/json",
                timestamp=event.timestamp
            )
            
            await self.exchange.publish(
                message,
                routing_key=routing_key
            )
            
            logger.info(f"Published event: {routing_key}")
        except Exception as e:
            logger.error(f"Failed to publish event {routing_key}: {str(e)}")
            raise
    
    async def publish_session_started(self, session_data: dict):
        """Publish session started event"""
        event = BaseEvent(
            event_type=EventType.SESSION_STARTED,
            timestamp=session_data['start_time'],
            data=session_data
        )
        await self.publish_event(event, "session.started")
    
    async def publish_section_changed(self, section_data: dict):
        """Publish section changed event - CRITICAL FOR YOUR USE CASE"""
        event = BaseEvent(
            event_type=EventType.SECTION_CHANGED,
            timestamp=section_data['timestamp'],
            data=section_data
        )
        await self.publish_event(event, "section.changed")
    
    async def publish_activity_logged(self, activity_data: dict):
        """Publish activity logged event"""
        event = BaseEvent(
            event_type=EventType.ACTIVITY_LOGGED,
            timestamp=activity_data['timestamp'],
            data=activity_data
        )
        await self.publish_event(event, "activity.logged")

# Singleton instance
message_publisher = MessagePublisher()
