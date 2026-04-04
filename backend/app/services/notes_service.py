import json
import re
from app.core.llm_utils import invoke_llm_json, _extract_json
from app.core.llm_factory import get_llm
from app.schemas.ai_schemas import NoteGenerationRequest, NoteGenerationResponse
from langchain_core.messages import SystemMessage, HumanMessage

class NotesService:
    def generate_notes(self, request: NoteGenerationRequest) -> NoteGenerationResponse:
        prefs = request.preferences

        detail_map = {"m": "minimal, concise summaries only", "a": "average, balanced detail", "b": "maximal, highly comprehensive detail"}
        tone_map = {"f": "formal and academic", "n": "informal, conversational and easy to read"}

        detail = detail_map.get(prefs.get("detail_level", "a"), "average")
        tone = tone_map.get(prefs.get("tone", "f"), "formal")

        flags = prefs.get("flags", "")
        extra = []
        if "i" in flags:
            extra.append("Include visual structured text or descriptions for diagrams.")
        if "c" in flags:
            extra.append("Include Anki-style Flashcards formatted inside a Markdown code block with '```FlashCard'.")
        if "F" in flags:
            extra.append("Include flowcharts or mind maps formatted using Mermaid.js syntax inside a '```mermaid' block.")

        system_prompt = f"""You are an expert AI Study Note Generator.
Convert the raw text into highly structured professional study notes in GitHub-style Markdown.
Detail Level: {detail}
Tone: {tone}
"""
        for e in extra:
            system_prompt += f"- {e}\n"

        system_prompt += """
Do NOT hallucinate information outside the raw content.
YOU MUST RESPOND WITH VALID JSON ONLY. Use exactly this schema:
{"markdown_content": "string (the full notes in GitHub-flavored Markdown)"}
Return ONLY the JSON."""

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"Raw Content:\n{request.raw_content}")
        ]

        try:
            return invoke_llm_json(messages, NoteGenerationResponse, temperature=0.3)
        except Exception as e:
            print(f"NotesService error: {e}")
            # Last resort: return raw LLM content as markdown
            try:
                llm = get_llm(temperature=0.3)
                result = llm.invoke(messages)
                content = getattr(result, "content", str(result)) or ""
                return NoteGenerationResponse(markdown_content=content)
            except:
                return NoteGenerationResponse(markdown_content=f"# Error\nNote generation failed: {str(e)}")
