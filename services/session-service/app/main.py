from fastapi import FastAPI
from contextlib import asynccontextmanager
from app.config import get_settings
from app.api import routes
from app.messaging.publisher import message_publisher
from app.database import db
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

settings = get_settings()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("Starting Session Management Service...")
    await db.connect()
    
    # Auto-seed required records
    try:
        dummy_college_id = "00000000-0000-0000-0000-000000000000"
        exists = await db.colleges.find_unique(where={"college_id": dummy_college_id})
        if not exists:
            await db.colleges.create(
                data={
                    "college_id": dummy_college_id,
                    "name": "Default College",
                    "slug": "default-college",
                    "is_active": True
                }
            )
            logger.info(f"Seeded dummy college: {dummy_college_id}")
    except Exception as e:
        logger.warning(f"Could not seed database: {e}")

    await message_publisher.connect()
    yield
    # Shutdown
    logger.info("Shutting down Session Management Service...")
    await db.disconnect()
    await message_publisher.disconnect()

app = FastAPI(
    title="Padhai Session Management Service",
    description="Tracks user study sessions and activities",
    version="1.0.0",
    lifespan=lifespan
)

# Include API routes
app.include_router(routes.router, prefix="/api/v1/sessions", tags=["sessions"])

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": settings.SERVICE_NAME
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=settings.SERVICE_PORT,
        reload=settings.DEBUG
    )
