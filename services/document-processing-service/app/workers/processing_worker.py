import logging
from celery import Celery
from app.config import get_settings

settings = get_settings()
logger = logging.getLogger(__name__)

# Configure Celery
celery_app = Celery(
    "document_processing",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND
)

@celery_app.task(name="process_document")
def process_document(document_id: str):
    logger.info(f"Processing document: {document_id} (dummy)")
    return {"status": "success", "document_id": document_id}
