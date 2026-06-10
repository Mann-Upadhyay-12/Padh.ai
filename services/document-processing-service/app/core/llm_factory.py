import logging
from app.config import get_settings
from langchain_openai import ChatOpenAI
from langchain_ollama import ChatOllama
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.language_models.chat_models import BaseChatModel

settings = get_settings()
logger = logging.getLogger(__name__)

def get_llm(model_provider: str = None, temperature: float = 0.0) -> BaseChatModel:
\
\
       
    provider = model_provider or getattr(settings, "PRIMARY_PROVIDER", "gemini")
    
    if provider.lower() == "openai":
        llm = ChatOpenAI(
            api_key=getattr(settings, "OPENAI_API_KEY", ""), 
            model=getattr(settings, "OPENAI_MODEL", "gpt-4o"), 
            temperature=temperature
        )
    elif provider.lower() == "gemini":
        llm = ChatGoogleGenerativeAI(
            google_api_key=getattr(settings, "GEMINI_API_KEY", ""), 
            model=getattr(settings, "GEMINI_MODEL", "gemini-1.5-pro"), 
            temperature=temperature,
            convert_system_message_to_human=True
        )
    elif provider.lower() == "ollama":
        llm = ChatOllama(
            model=getattr(settings, "OLLAMA_MODEL", "llama3"), 
            temperature=temperature, 
            base_url=getattr(settings, "OLLAMA_URL", "http://127.0.0.1:11434")
        )
    else:
                                             
        logger.warning(f"Unsupported provider: {provider}, falling back to Gemini")
        llm = ChatGoogleGenerativeAI(
            google_api_key=getattr(settings, "GEMINI_API_KEY", ""), 
            model="gemini-1.5-flash", 
            temperature=temperature
        )

    return llm
