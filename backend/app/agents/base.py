import os
from dotenv import load_dotenv
from langchain_ollama import ChatOllama
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from app.schemas.context import ContextData
from typing import Optional

try:
    from langchain_openai import ChatOpenAI
    OPENAI_AVAILABLE = True
except ImportError:
    OPENAI_AVAILABLE = False

load_dotenv()

class BaseAgent:
    def __init__(self, name: str, role_description: str):
        self.name = name
        self.role_description = role_description
        
        # Check if we should use OpenAI or local Ollama
        openai_api_key = os.getenv("OPENAI_API_KEY")
        
        if openai_api_key and openai_api_key != "dummy-key" and OPENAI_AVAILABLE:
            self.llm = ChatOpenAI(
                model=os.getenv("OPENAI_MODEL", "gpt-4-turbo-preview"),
                temperature=0.7,
                api_key=openai_api_key
            )
        else:
            # Fallback to local Ollama
            ollama_base_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
            ollama_model = os.getenv("OLLAMA_MODEL", "dolphin-llama3:latest")
            print(f"Initializing {self.name} with model: {ollama_model} at {ollama_base_url}")
            self.llm = ChatOllama(
                model=ollama_model,
                base_url=ollama_base_url,
                temperature=0.7
            )

    def _get_context_str(self, context: ContextData) -> str:
        ctx_parts = [
            f"Current URL: {context.url}",
            f"Course: {context.course_name or 'N/A'}",
            f"Topic: {context.topic or 'N/A'}",
            f"Progress: {context.progress or 0}%"
        ]
        if context.page_content:
            ctx_parts.append(f"Page Content: {context.page_content[:500]}...")
        return "\n".join(ctx_parts)

    async def run(self, context: ContextData, user_message: Optional[str] = None) -> str:
        raise NotImplementedError("Subclasses must implement run")
