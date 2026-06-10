from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
              
    DATABASE_URL: str = "postgresql+asyncpg://postgres:root@localhost:5432/padhai_app_db"
    
                         
    REDIS_URL: str = "redis://localhost:6379/1"
    
             
    SERVICE_NAME: str = "reading-progress-service"
    SERVICE_PORT: int = 8003
    DEBUG: bool = True
    
                    
    SESSION_SERVICE_URL: str = "http://localhost:8002"
    
                                
    SECTION_CHANGE_THRESHOLD: float = 0.5                                        
    PROGRESS_UPDATE_DEBOUNCE_SECONDS: int = 2                          
    COMPLETION_THRESHOLD: float = 0.95                            
    
    class Config:
        env_file = ".env"

@lru_cache()
def get_settings():
    return Settings()
