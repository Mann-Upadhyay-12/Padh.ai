from fastapi import FastAPI, Depends
from contextlib import asynccontextmanager
from sqlalchemy.orm import Session
from app.config import get_settings
from app.database import get_db
from app.workers.analytics_worker import analytics_worker
from app.api import routes
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

settings = get_settings()

@asynccontextmanager
async def lifespan(app: FastAPI):
             
    logger.info("Starting Analytics Service...")
    analytics_worker.start()
    yield
              
    logger.info("Shutting down Analytics Service...")
    analytics_worker.stop()

app = FastAPI(
    title="Padhai Analytics Service",
    description="Analytics and metrics processing microservice",
    version="1.0.0",
    lifespan=lifespan
)

                    
app.include_router(routes.router, prefix="/api/v1/analytics", tags=["analytics"])

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": settings.SERVICE_NAME,
        "worker_running": analytics_worker.is_running
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=settings.SERVICE_PORT,
        reload=settings.DEBUG
    )
