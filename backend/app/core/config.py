from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PRIMARY_PROVIDER: str = "openai"                                  
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"
    
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-1.5-flash"
    
    OLLAMA_MODEL: str = "gemma4:e3b"

    class Config:
        env_file = ".env"
        extra = "ignore"                                  

settings = Settings()
