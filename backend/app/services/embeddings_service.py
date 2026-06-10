import logging
from typing import List
from app.core.config import settings
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_openai import OpenAIEmbeddings

logger = logging.getLogger(__name__)

class EmbeddingsService:
    def __init__(self):
        provider = (settings.PRIMARY_PROVIDER or "gemini").lower()
        if provider == "openai":
            self.embeddings = OpenAIEmbeddings(
                api_key=settings.OPENAI_API_KEY,
                model="text-embedding-3-small"
            )
        else:
                               
            self.embeddings = GoogleGenerativeAIEmbeddings(
                google_api_key=settings.GEMINI_API_KEY,
                model="models/embedding-001"
            )

    def get_embeddings(self, text: str) -> List[float]:
                                                     
        try:
            return self.embeddings.embed_query(text)
        except Exception as e:
            logger.error(f"Error generating embeddings: {str(e)}")
            return []

    async def aget_embeddings(self, text: str) -> List[float]:
                                                             
        try:
            return await self.embeddings.aembed_query(text)
        except Exception as e:
            logger.error(f"Error generating embeddings: {str(e)}")
            return []

embeddings_service = EmbeddingsService()
