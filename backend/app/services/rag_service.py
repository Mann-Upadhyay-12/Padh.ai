import json
import re
from typing import List, Optional
from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.llm_factory import get_llm
from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.models.document import DocumentSection
from app.services.embeddings_service import embeddings_service
from app.schemas.ai_schemas import TutorChatRequest, TutorChatResponse
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage

class RAGService:
    def __init__(self):
        self.llm = get_llm(temperature=0.5)
        self.provider = (settings.PRIMARY_PROVIDER or "ollama").lower()

    async def _get_relevant_segments(self, query: str, document_id: str, limit: int = 5) -> List[str]:
                                                                      
        try:
                                                 
            query_embedding = await embeddings_service.aget_embeddings(query)
            if not query_embedding:
                return []

                                
            async with AsyncSessionLocal() as db:
                                                                                   
                                                                                               
                                                             
                stmt = select(DocumentSection.content_text).where(
                    and_(
                        DocumentSection.document_id == document_id,
                        DocumentSection.embedding != None
                    )
                ).order_by(
                    DocumentSection.embedding.cosine_distance(query_embedding)
                ).limit(limit)
                
                result = await db.execute(stmt)
                segments = [row[0] for row in result.all() if row[0]]
                return segments
        except Exception as e:
            print(f"ERROR in vector search: {str(e)}")
            return []
        
    async def chat(self, request: TutorChatRequest) -> TutorChatResponse:
        system_prompt = """You are a highly intelligent, contextual AI Academic Tutor.
Your goal is to help the student understand the provided text segments.
Ground your response in the provided Document Segments. Use them to provide accurate, relevant answers.
Cite your sources by referring to the specific segment or concept.
If the information is not in the segments, say you couldn't find it in the document but provide a general academic answer.

YOU MUST RESPOND WITH VALID JSON ONLY. No prose before or after the JSON. Use exactly this schema:
{
  "answer": "<your full answer here>",
  "citations": ["<citation 1>", "<citation 2>"],
  "suggested_follow_ups": ["<follow up 1>", "<follow up 2>"]
}
"""
        
        messages = [SystemMessage(content=system_prompt)]
        
                                                               
        relevant_segments = []
        doc_id = getattr(request, 'document_id', None) or (request.context.document_id if request.context else None)
        
        if doc_id:
            print(f"DEBUG: Fetching relevant segments for doc: {doc_id}")
            relevant_segments = await self._get_relevant_segments(request.user_query, doc_id)
        
                                                             
        if request.context and request.context.document_segments:
            relevant_segments.extend(request.context.document_segments)
            
                               
        relevant_segments = list(dict.fromkeys(relevant_segments))[:8]

                                 
        context_str = "Document Segments:\n"
        if relevant_segments:
            for idx, seg in enumerate(relevant_segments):
                context_str += f"Segment [{idx}]: {seg}\n"
        else:
            context_str += "None provided. Answer based on general knowledge."
        messages.append(SystemMessage(content=context_str))
        
                             
        if request.context:
            for msg in request.context.chat_history:
                if msg.get("role") == "user":
                    messages.append(HumanMessage(content=msg.get("content", "")))
                elif msg.get("role") == "assistant":
                    messages.append(AIMessage(content=msg.get("content", "")))
                    
                                  
        messages.append(HumanMessage(content=request.user_query))
        
        try:
            print(f"DEBUG: Invoking LLM ({self.provider}) for query: {request.user_query}")
                                                                        
                                                               
            if hasattr(self.llm, 'ainvoke'):
                result = await self.llm.ainvoke(messages)
            else:
                result = self.llm.invoke(messages)
            
                                                    
            content = getattr(result, 'content', None)
            if content is None:
                content = str(result) if result is not None else ""
            
            if not content or content.strip() in ("", "None"):
                return TutorChatResponse(
                    answer="I processed your request but the AI returned an empty response. Please try again.",
                    suggested_follow_ups=["Try asking a more specific question", "What topic would you like to explore?"]
                )
            
            json_str = content.strip()
            
                                                   
            if "```json" in json_str:
                json_str = json_str.split("```json")[-1].split("```")[0].strip()
            elif "```" in json_str:
                json_str = json_str.split("```")[-2].strip() if json_str.count("```") >= 2 else json_str
            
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
