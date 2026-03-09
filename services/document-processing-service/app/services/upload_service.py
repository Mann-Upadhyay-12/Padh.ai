import logging
from fastapi import UploadFile

logger = logging.getLogger(__name__)

class UploadService:
    def __init__(self):
        logger.info("Upload Service initialized (dummy).")

    async def handle_upload(self, file: UploadFile, user_id: str):
        logger.info(f"Handling upload for file: {file.filename} (dummy)")
        return {"filename": file.filename, "status": "dummy upload"}

upload_service = UploadService()
