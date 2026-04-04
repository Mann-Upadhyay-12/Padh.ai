from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql+asyncpg://postgres:root@localhost:5432/padhai_app_db"
    
    # Redis (for caching)
    REDIS_URL: str = "redis://localhost:6379/1"
    
    # Service
    SERVICE_NAME: str = "reading-progress-service"
    SERVICE_PORT: int = 8003
    DEBUG: bool = True
    
    # Other Services
    SESSION_SERVICE_URL: str = "http://localhost:8002"
    
    # Progress Tracking Settings
    SECTION_CHANGE_THRESHOLD: float = 0.5  # 50% scroll to trigger section change
    PROGRESS_UPDATE_DEBOUNCE_SECONDS: int = 2  # Debounce rapid updates
    COMPLETION_THRESHOLD: float = 0.95  # 95% to mark as completed
    
    class Config:
        env_file = ".env"

@lru_cache()
def get_settings():
    return Settings()
