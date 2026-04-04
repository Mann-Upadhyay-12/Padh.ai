from pydantic_settings import BaseSettings
from dotenv import load_dotenv
import os

load_dotenv()


class Settings(BaseSettings):
    MAIL_SERVER: str = os.getenv("SMTP_HOST", "smtp.gmail.com")
    MAIL_PORT: int = int(os.getenv("SMTP_PORT", "587"))
    MAIL_USERNAME: str = os.getenv("SMTP_USER", "your_email@gmail.com")
    MAIL_PASSWORD: str = os.getenv("SMTP_PASS", "your_app_password")
    MAIL_FROM: str = os.getenv("MAIL_FROM", os.getenv("SMTP_USER", "your_email@gmail.com"))
    RABBITMQ_URL: str = os.getenv("RABBITMQ_URL", "amqp://guest:guest@localhost:5672/")

    class Config:
        env_file = ".env"


settings = Settings()
