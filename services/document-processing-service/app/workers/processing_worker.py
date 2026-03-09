import logging

logger = logging.getLogger(__name__)

def process_document(document_id: str):
    logger.info(f"Processing document: {document_id} (dummy)")
