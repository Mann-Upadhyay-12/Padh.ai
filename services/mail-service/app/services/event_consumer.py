import aio_pika
import json
import asyncio
from app.core.config import settings
from app.services.mail_service import mail_service
import logging

logger = logging.getLogger(__name__)

class EventConsumer:
    def __init__(self):
        self.connection = None
        self.channel = None
        self.queue = None
        self._closing = False

    async def connect(self):
        self.connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
        self.channel = await self.connection.channel()
                                                   
        await self.channel.set_qos(prefetch_count=10)
        
        self.queue = await self.channel.declare_queue("email.send", durable=True)
        logger.info("Connected to RabbitMQ and declared queue email.send")

    async def disconnect(self):
        self._closing = True
        if self.connection:
            await self.connection.close()
            logger.info("Disconnected from RabbitMQ")

    async def on_message(self, message: aio_pika.IncomingMessage):
        async with message.process():
            try:
                email_data = json.loads(message.body.decode())
                logger.info(f"Received email event for {email_data.get('to_email')}")
                
                await mail_service.send_email(
                    to_email=email_data['to_email'],
                    subject=email_data['subject'],
                    body=email_data['body']
                )
            except Exception as e:
                logger.error(f"Error processing message: {e}")
                                                                    
                                              

    async def start_consuming(self):
        if not self.queue:
            await self.connect()
        
        logger.info("Starting consuming messages...")
        await self.queue.consume(self.on_message)
                         
        while not self._closing:
            await asyncio.sleep(1)

event_consumer = EventConsumer()
