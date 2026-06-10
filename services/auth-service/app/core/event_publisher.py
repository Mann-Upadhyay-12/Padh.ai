import aio_pika
import asyncio
import json
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)

class EventPublisher:
    def __init__(self):
        self.connection = None
        self.channel = None

    async def connect(self, max_retries=10, retry_delay=2):
        if not self.connection:
            retries = 0
            while retries < max_retries:
                try:
                    self.connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
                    self.channel = await self.connection.channel()
                    logger.info("Connected to RabbitMQ")
                    return
                except (Exception, aio_pika.exceptions.AMQPConnectionError) as e:
                    retries += 1
                    if retries >= max_retries:
                        logger.error(f"Failed to connect to RabbitMQ after {max_retries} attempts: {e}")
                        raise
                    logger.warning(f"Connection to RabbitMQ failed (attempt {retries}/{max_retries}): {e}. Retrying in {retry_delay}s...")
                    await asyncio.sleep(retry_delay)
                    retry_delay *= 1.5                      

    async def disconnect(self):
        if self.connection:
            await self.connection.close()
            logger.info("Disconnected from RabbitMQ")

    async def publish_email_event(self, email_data: dict):
        if not self.channel:
            await self.connect()
        
        message = aio_pika.Message(
            body=json.dumps(email_data).encode(),
            content_type="application/json"
        )
        
        await self.channel.default_exchange.publish(
            message,
            routing_key="email.send"
        )
        logger.info(f"Published email event for {email_data.get('to_email')}")

event_publisher = EventPublisher()
