from pydantic_settings import BaseSettings
from functools import lru_cache
from pathlib import Path

class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql+asyncpg://postgres:root@postgres:5432/padhai_app_db"
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/3"
    
    # RabbitMQ
    RABBITMQ_URL: str = "amqp://guest:guest@localhost:5672/"
    
    # Celery
    CELERY_BROKER_URL: str = "redis://localhost:6379/4"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/5"
    
    # Service
    SERVICE_NAME: str = "document-processing-service"
    SERVICE_PORT: int = 8005
    DEBUG: bool = True
    
    # File Storage
    STORAGE_TYPE: str = "local"  # 'local', 's3', 'minio'
    LOCAL_STORAGE_PATH: str = "./storage/documents"
    
    # S3 Settings (if using S3)
    S3_BUCKET_NAME: str = "padhai-documents"
    S3_REGION: str = "us-east-1"
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    
    # MinIO Settings (if using MinIO)
    MINIO_ENDPOINT: str = "localhost:9000"
    MINIO_ACCESS_KEY: str = "minioadmin"
    MINIO_SECRET_KEY: str = "minioadmin"
    MINIO_BUCKET_NAME: str = "documents"
    
    # Upload Settings
    MAX_UPLOAD_SIZE_MB: int = 1024
    ALLOWED_EXTENSIONS: list = [".pdf", ".pptx", ".ppt", ".docx", ".doc", ".txt", ".md", ".mp4", ".mov", ".avi"]
    
    # Processing Settings
    ENABLE_OCR: bool = False  # Enable OCR for scanned PDFs
    MIN_SECTION_LENGTH: int = 100  # Minimum characters for a section
    MAX_SECTIONS_PER_DOCUMENT: int = 500
    
    # NLP Model
    SPACY_MODEL: str = "en_core_web_sm"
    
    class Config:
        env_file = ".env"

@lru_cache()
def get_settings():
    return Settings()