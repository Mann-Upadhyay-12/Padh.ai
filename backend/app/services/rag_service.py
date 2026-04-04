import json
import re
from app.core.llm_factory import get_llm
from app.core.config import settings
from app.schemas.ai_schemas import TutorChatRequest, TutorChatResponse
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage

class RAGService:
    def __init__(self):
        # Use plain LLM (no structured_output) - we parse JSON manually.
        # with_structured_output is unreliable with Ollama and returns None.
        self.llm = get_llm(temperature=0.5)
        self.provider = (settings.PRIMARY_PROVIDER or "ollama").lower()
        
    def chat(self, request: TutorChatRequest) -> TutorChatResponse:
        system_prompt = """You are a highly intelligent, contextual AI Academic Tutor.
Your goal is to help the student understand the provided text segments.
Ground your response in the provided Document Segments when possible.
If no segments are provided, answer based on general academic knowledge.

YOU MUST RESPOND WITH VALID JSON ONLY. No prose before or after the JSON. Use exactly this schema:
{
  "answer": "<your full answer here>",
  "citations": [],
  "suggested_follow_ups": ["<follow up 1>", "<follow up 2>"]
}
"""
        
        messages = [SystemMessage(content=system_prompt)]
        
        # Inject context segments
        context_str = "Document Segments:\n"
        if request.context and request.context.document_segments:
            for idx, seg in enumerate(request.context.document_segments):
                context_str += f"Segment [{idx}]: {seg}\n"
        else:
            context_str += "None provided. Answer based on general knowledge."
        messages.append(SystemMessage(content=context_str))
        
        # Inject chat history
        if request.context:
            for msg in request.context.chat_history:
                if msg.get("role") == "user":
                    messages.append(HumanMessage(content=msg.get("content", "")))
                elif msg.get("role") == "assistant":
                    messages.append(AIMessage(content=msg.get("content", "")))
                    
        # Inject the current query
        messages.append(HumanMessage(content=request.user_query))
        
        try:
            print(f"DEBUG: Invoking LLM ({self.provider}) for query: {request.user_query}")
            result = self.llm.invoke(messages)
            print(f"DEBUG: LLM Result type: {type(result)}")
            
            # Already the right type (some providers return structured output directly)
            if isinstance(result, TutorChatResponse):
                return result

            # Extract text content from the response
            content = getattr(result, 'content', None)
            if content is None:
                content = str(result) if result is not None else ""
            
            print(f"DEBUG: LLM Raw Content (first 300 chars): {str(content)[:300]}")
            
            if not content or content.strip() in ("", "None"):
                return TutorChatResponse(
                    answer="I processed your request but the AI returned an empty response. Please try again.",
                    suggested_follow_ups=["Try asking a more specific question", "What topic would you like to explore?"]
                )
            
            # Try to extract JSON from the content (handles markdown code blocks too)
            json_str = content.strip()
            
            # Strip markdown code blocks if present
            if "```json" in json_str:
                json_str = json_str.split("```json")[-1].split("```")[0].strip()
            elif "```" in json_str:
                json_str = json_str.split("```")[-2].strip() if json_str.count("```") >= 2 else json_str
            
            # Find JSON object using regex as last resort
            if not json_str.startswith("{"):
                match = re.search(r'\{.*\}', json_str, re.DOTALL)
                if match:
                    json_str = match.group(0)

            try:
                data = json.loads(json_str)
                return TutorChatResponse(
                    answer=data.get("answer", content),
                    citations=data.get("citations", []),
                    suggested_follow_ups=data.get("suggested_follow_ups", [])
                )
            except json.JSONDecodeError:
                # LLM didn't return valid JSON — use raw content as the answer
                print(f"DEBUG: JSON parse failed, using raw content as answer.")
                return TutorChatResponse(
                    answer=content,
                    citations=[],
                    suggested_follow_ups=[]
                )
                
        except Exception as e:
            print(f"ERROR in RAGService: {str(e)}")
            return TutorChatResponse(
                answer=f"I encountered an error processing your request. Please try again.",
                citations=[],
                suggested_follow_ups=[]
            )
