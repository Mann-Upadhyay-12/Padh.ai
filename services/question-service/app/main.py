from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import asyncio
import logging

from app.config import get_settings
from app.api import routes
from app.messaging.consumer import message_consumer
from app.messaging.publisher import message_publisher
from app.database import db

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

settings = get_settings()

# Background task for consuming messages
consumer_task = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("🚀 Starting Question Service...")
    await db.connect()
    
    # Connect publisher
    await message_publisher.connect()
    
    # Start consumer in background
    global consumer_task
    consumer_task = asyncio.create_task(message_consumer.start_consuming())
    
    logger.info("✓ Question Service started and listening for events")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Question Service...")
    
    # Cancel consumer task
    if consumer_task:
        consumer_task.cancel()
        try:
            await consumer_task
        except asyncio.CancelledError:
            pass
    
    await message_consumer.disconnect()
    await message_publisher.disconnect()
    await db.disconnect()

app = FastAPI(
    title="Padhai Question Service",
    description="Manages questions and triggers AI generation",
    version="1.0.0",
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routes
app.include_router(routes.router, prefix="/api/v1/questions", tags=["questions"])

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": settings.SERVICE_NAME,
        "consumer_running": consumer_task is not None and not consumer_task.done()
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=settings.SERVICE_PORT,
        reload=settings.DEBUG
    )
