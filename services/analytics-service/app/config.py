from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql+asyncpg://postgres:root@localhost:5432/padhai_analytics_db"
    DATABASE_URL_SYNC: str = "postgresql://postgres:root@localhost:5432/padhai_analytics_db"
    
    # Redis (for distributed locking)
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # Service
    SERVICE_NAME: str = "analytics-service"
    SERVICE_PORT: int = 8001
    DEBUG: bool = True
    
    # Job Schedules (cron expressions)
    SCHEDULE_HOURLY_JOBS: str = "0 * * * *"      # Every hour
    SCHEDULE_DAILY_JOBS: str = "0 2 * * *"       # 2 AM daily
    SCHEDULE_WEEKLY_JOBS: str = "0 3 * * 0"      # 3 AM Sunday
    
    # Job Settings
    MAX_CONCURRENT_JOBS: int = 3
    JOB_TIMEOUT_SECONDS: int = 3600  # 1 hour
    
    class Config:
        env_file = ".env"
        case_sensitive = True

@lru_cache()
def get_settings():
    return Settings()
