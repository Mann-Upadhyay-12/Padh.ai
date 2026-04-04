from app.core.llm_utils import invoke_llm_json
from app.schemas.ai_schemas import LibrarySearchRequest, LibrarySearchResponse
from langchain_core.messages import SystemMessage, HumanMessage

class LibrarySearchService:
    def cross_doc_search(self, request: LibrarySearchRequest) -> LibrarySearchResponse:
        system_prompt = """You are a Universal Knowledge Synthesizer.
Synthesize a comprehensive answer using the provided document segments.
Build a source_map listing the unique document names referenced.

YOU MUST RESPOND WITH VALID JSON ONLY. Use exactly this schema:
{
  "unified_answer": "string",
  "source_map": ["doc_name_1", "doc_name_2"]
}
Return ONLY the JSON."""

        segments_str = ""
        for seg in request.top_segments:
            segments_str += f"\nFrom Document: {seg.doc_name}\nText: {seg.text}\n"

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"Document Segments:\n{segments_str}\n\nUser Query: {request.user_query}")
        ]

        try:
            return invoke_llm_json(messages, LibrarySearchResponse, temperature=0.5)
        except Exception as e:
            print(f"LibrarySearchService error: {e}")
            return LibrarySearchResponse(
                unified_answer=f"Search failed: {str(e)}",
                source_map=[]
            )
