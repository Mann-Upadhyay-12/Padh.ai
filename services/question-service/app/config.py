from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
              
    DATABASE_URL: str = "postgresql+asyncpg://postgres:root@localhost:5432/padhai_app_db"
    
           
    REDIS_URL: str = "redis://localhost:6379/2"
    
              
    RABBITMQ_URL: str = "amqp://guest:guest@localhost:5672/"
    
             
    SERVICE_NAME: str = "question-service"
    SERVICE_PORT: int = 8004
    DEBUG: bool = True
    
                    
    AI_ORCHESTRATION_SERVICE_URL: str = "http://localhost:8005"
    
                       
    MIN_QUESTIONS_PER_SECTION: int = 3
    MAX_QUESTIONS_PER_SECTION: int = 10
    QUESTION_CACHE_TTL: int = 3600          
    
                            
    AI_GENERATION_TIMEOUT: int = 60              
    
    class Config:
        env_file = ".env"

@lru_cache()
def get_settings():
    return Settings()
