from app.core.config import settings
from langchain_openai import ChatOpenAI
from langchain_ollama import ChatOllama
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.language_models.chat_models import BaseChatModel

def get_llm(model_provider: str = None, structured_output_schema = None, temperature: float = 0.0) -> BaseChatModel:
    """
    Returns an LLM instance based on the `.env` PRIMARY_PROVIDER or the explicit override.
    """
    provider = model_provider or settings.PRIMARY_PROVIDER
    
    if provider.lower() == "openai":
        llm = ChatOpenAI(
            api_key=settings.OPENAI_API_KEY, 
            model=settings.OPENAI_MODEL, 
            temperature=temperature
        )
    elif provider.lower() == "gemini":
        llm = ChatGoogleGenerativeAI(
            google_api_key=settings.GEMINI_API_KEY, 
            model=settings.GEMINI_MODEL, 
            temperature=temperature,
            convert_system_message_to_human=True
        )
    elif provider.lower() == "ollama":
        llm = ChatOllama(
            model=settings.OLLAMA_MODEL, 
            temperature=temperature, 
            base_url="http://127.0.0.1:11434"
        )
    else:
        raise ValueError(f"Unsupported provider: {provider}")

    if structured_output_schema:
        return llm.with_structured_output(structured_output_schema)
    
    return llm
