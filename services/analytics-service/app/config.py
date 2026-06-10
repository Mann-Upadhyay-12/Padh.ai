from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
              
    DATABASE_URL: str = "postgresql+asyncpg://postgres:root@localhost:5432/padhai_analytics_db"
    DATABASE_URL_SYNC: str = "postgresql://postgres:root@localhost:5432/padhai_analytics_db"
    
                                     
    REDIS_URL: str = "redis://localhost:6379/0"
    
             
    SERVICE_NAME: str = "analytics-service"
    SERVICE_PORT: int = 8001
    DEBUG: bool = True
    
                                      
    SCHEDULE_HOURLY_JOBS: str = "0 * * * *"                  
    SCHEDULE_DAILY_JOBS: str = "0 2 * * *"                   
    SCHEDULE_WEEKLY_JOBS: str = "0 3 * * 0"                   
    
                  
    MAX_CONCURRENT_JOBS: int = 3
    JOB_TIMEOUT_SECONDS: int = 3600          
    
    class Config:
        env_file = ".env"
        case_sensitive = True

@lru_cache()
def get_settings():
    return Settings()
