from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging
from pathlib import Path

from app.config import get_settings
from app.api import routes
from app.messaging.publisher import message_publisher
from app.database import db

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

settings = get_settings()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("🚀 Starting Document Processing Service...")
    await db.connect()
    
    # Create storage directories
    Path(settings.LOCAL_STORAGE_PATH).mkdir(parents=True, exist_ok=True)
    logger.info(f"Storage directory: {settings.LOCAL_STORAGE_PATH}")
    
    # Connect to message publisher
    try:
        await message_publisher.connect()
        logger.info("✓ Connected to RabbitMQ")
    except Exception as e:
        logger.warning(f"Failed to connect to RabbitMQ: {str(e)}")
    
    logger.info("✓ Document Processing Service started successfully")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Document Processing Service...")
    await db.disconnect()
    await message_publisher.disconnect()

app = FastAPI(
    title="Padhai Document Processing Service",
    description="Upload, parse, and process educational documents",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure properly in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(routes.router, prefix="/api/v1/documents", tags=["documents"])

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": settings.SERVICE_NAME,
        "storage_type": settings.STORAGE_TYPE,
        "celery_broker": "connected" if settings.CELERY_BROKER_URL else "not configured"
    }

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": settings.SERVICE_NAME,
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=settings.SERVICE_PORT,
        reload=settings.DEBUG
    )