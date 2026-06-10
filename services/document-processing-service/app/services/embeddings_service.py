import logging
from typing import List
from app.config import get_settings
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_openai import OpenAIEmbeddings

settings = get_settings()
logger = logging.getLogger(__name__)

class EmbeddingsService:
    def __init__(self):
        provider = getattr(settings, "PRIMARY_PROVIDER", "gemini")
        if provider.lower() == "openai":
            self.embeddings = OpenAIEmbeddings(
                api_key=getattr(settings, "OPENAI_API_KEY", ""),
                model="text-embedding-3-small"
            )
        else:
            self.embeddings = GoogleGenerativeAIEmbeddings(
                google_api_key=getattr(settings, "GEMINI_API_KEY", ""),
                model="models/embedding-001"
            )

    async def get_embeddings(self, text: str) -> List[float]:
                                                     
        try:
            return await self.embeddings.aembed_query(text)
        except Exception as e:
            logger.error(f"Error generating embeddings: {str(e)}")
            return []

    async def get_embeddings_batch(self, texts: List[str]) -> List[List[float]]:
                                                       
        try:
            return await self.embeddings.aembed_documents(texts)
        except Exception as e:
            logger.error(f"Error generating embeddings batch: {str(e)}")
            return []

embeddings_service = EmbeddingsService()
