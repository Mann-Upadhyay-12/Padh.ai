from pydantic_settings import BaseSettings
from functools import lru_cache
from pathlib import Path

class Settings(BaseSettings):
              
    DATABASE_URL: str = "postgresql://postgres:root@localhost:5432/padhai_app_db"
    
           
    REDIS_URL: str = "redis://localhost:6379/3"
    
              
    RABBITMQ_URL: str = "amqp://guest:guest@localhost:5672/"
    
            
    CELERY_BROKER_URL: str = "redis://localhost:6379/4"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/5"
    
             
    SERVICE_NAME: str = "document-processing-service"
    SERVICE_PORT: int = 8005
    DEBUG: bool = True
    
                  
    STORAGE_TYPE: str = "local"                          
    LOCAL_STORAGE_PATH: str = "./storage/documents"
    
                               
    S3_BUCKET_NAME: str = "padhai-documents"
    S3_REGION: str = "us-east-1"
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    
                                     
    MINIO_ENDPOINT: str = "localhost:9000"
    MINIO_ACCESS_KEY: str = "minioadmin"
    MINIO_SECRET_KEY: str = "minioadmin"
    MINIO_BUCKET_NAME: str = "documents"
    
                     
    MAX_UPLOAD_SIZE_MB: int = 1024
    ALLOWED_EXTENSIONS: list = [".pdf", ".pptx", ".ppt", ".docx", ".doc", ".txt", ".md", ".mp4", ".mov", ".avi"]
    
                         
    ENABLE_OCR: bool = False                               
    MIN_SECTION_LENGTH: int = 100                                    
    MAX_SECTIONS_PER_DOCUMENT: int = 500
    
               
    SPACY_MODEL: str = "en_core_web_sm"
    
    class Config:
        env_file = ".env"

@lru_cache()
def get_settings():
    return Settings()