from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql+asyncpg://postgres:root@localhost:5432/padhai_app_db"
    EVENTS_DATABASE_URL: str = "postgresql+asyncpg://postgres:root@localhost:5432/padhai_events_db"
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # RabbitMQ
    RABBITMQ_URL: str = "amqp://guest:guest@localhost:5672/"
    
    # Service
    SERVICE_NAME: str = "session-service"
    SERVICE_PORT: int = 8002
    DEBUG: bool = True
    
    # Other Services URLs (for HTTP calls if needed)
    READING_PROGRESS_SERVICE_URL: str = "http://localhost:8003"
    QUESTION_SERVICE_URL: str = "http://localhost:8004"
    
    # Session Settings
    SESSION_TIMEOUT_MINUTES: int = 60
    INACTIVITY_THRESHOLD_MINUTES: int = 30
    
    class Config:
        env_file = ".env"

@lru_cache()
def get_settings():
    return Settings()
