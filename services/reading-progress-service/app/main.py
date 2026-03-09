from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.api import routes
from app.database import db
import logging
from contextlib import asynccontextmanager

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

settings = get_settings()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("🚀 Reading Progress Service Starting")
    await db.connect()
    yield
    # Shutdown
    logger.info("Shutting down Reading Progress Service")
    await db.disconnect()

app = FastAPI(
    title="Padhai Reading Progress Service",
    description="Tracks user reading progress and detects section changes",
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
app.include_router(routes.router, prefix="/api/v1/progress", tags=["progress"])

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": settings.SERVICE_NAME
    }

@app.on_event("startup")
async def startup():
    logger.info("🚀 Reading Progress Service Started")

@app.on_event("shutdown")
async def shutdown():
    logger.info("Shutting down Reading Progress Service")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=settings.SERVICE_PORT,
        reload=settings.DEBUG
    )
