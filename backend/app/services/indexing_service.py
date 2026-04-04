from app.core.llm_utils import invoke_llm_json
from app.schemas.ai_schemas import DocIndexRequest, DocIndexResponse, MappedConcept
from langchain_core.messages import SystemMessage, HumanMessage

class IndexingService:
    def index_document(self, request: DocIndexRequest) -> DocIndexResponse:
        subject_str = f"Subject Context: {request.subject_context}\n" if request.subject_context else ""
        system_prompt = f"""You are an Expert AI Syllabus Mapper.
Analyze these structural sections of a {request.source_type} named "{request.document_title}".
Map sections to broader semantic concepts for mastery tracking.
{subject_str}
YOU MUST RESPOND WITH VALID JSON ONLY. Use exactly this schema:
{{
  "global_summary": "2-sentence summary of the document",
  "mapped_concepts": [
    {{
      "concept": "concept name",
      "related_sections": ["Section Title 1", "Section Title 2"],
      "importance": "high | medium | low"
    }}
  ],
  "suggested_tags": ["tag1", "tag2"]
}}
Return ONLY the JSON."""

        doc_str = ""
        for sec in request.structure:
            doc_str += f"\nSection: {sec.section_title} (Page {sec.page_number})\nSnippet: {sec.content_snippet}\n"

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"Document Structure:\n{doc_str}")
        ]

        try:
            return invoke_llm_json(messages, DocIndexResponse, temperature=0.2)
        except Exception as e:
            print(f"IndexingService error: {e}")
            return DocIndexResponse(
                global_summary=f"Document indexing encountered an error: {str(e)}",
                mapped_concepts=[],
                suggested_tags=[]
            )
