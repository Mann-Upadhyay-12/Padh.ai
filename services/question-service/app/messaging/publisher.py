import json
import logging
from datetime import datetime
import aio_pika
from aio_pika import Message, DeliveryMode
from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

class MessagePublisher:
    
    def __init__(self):
        self.connection = None
        self.channel = None
        self.exchange = None
    
    async def connect(self):
                                 
        try:
            self.connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
            self.channel = await self.connection.channel()
            
            self.exchange = await self.channel.declare_exchange(
                "padhai_events",
                aio_pika.ExchangeType.TOPIC,
                durable=True
            )
            
            logger.info("Publisher connected to RabbitMQ")
        except Exception as e:
            logger.error(f"Failed to connect publisher: {str(e)}")
            raise
    
    async def publish_ai_generation_request(self, data: dict):
                                                                 
        
        if not self.exchange:
            await self.connect()
        
        message_body = {
            'event_type': 'ai.questions.generate',
            'timestamp': datetime.utcnow().isoformat(),
            'service': 'question-service',
            'data': data
        }
        
        message = Message(
            body=json.dumps(message_body).encode(),
            delivery_mode=DeliveryMode.PERSISTENT,
            content_type="application/json"
        )
        
        await self.exchange.publish(
            message,
            routing_key="ai.questions.generate"
        )
        
        logger.info(f"Published AI generation request for section {data['section_id']}")
    
    async def publish_questions_ready(self, data: dict):
                                                    
        
        message_body = {
            'event_type': 'questions.ready',
            'timestamp': datetime.utcnow().isoformat(),
            'service': 'question-service',
            'data': data
        }
        
        message = Message(
            body=json.dumps(message_body).encode(),
            delivery_mode=DeliveryMode.PERSISTENT,
            content_type="application/json"
        )
        
        await self.exchange.publish(
            message,
            routing_key="questions.ready"
        )
        
        logger.info(f"Published questions ready event")
    
    async def disconnect(self):
                              
        if self.connection and not self.connection.is_closed:
            await self.connection.close()

                    
message_publisher = MessagePublisher()
