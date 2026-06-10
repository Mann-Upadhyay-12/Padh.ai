import json
import re
from app.core.llm_utils import invoke_llm_json, ainvoke_llm_json, _extract_json
from app.core.llm_factory import get_llm
from app.schemas.ai_schemas import NoteGenerationRequest, NoteGenerationResponse
from langchain_core.messages import SystemMessage, HumanMessage

class NotesService:
    async def generate_notes(self, request: NoteGenerationRequest) -> NoteGenerationResponse:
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
            SystemMessage(content=system_prompt)
        ]

        if request.raw_content and request.raw_content.strip():
            messages.append(HumanMessage(content=f"Raw Content to summarize:\n{request.raw_content}"))
        
        if request.custom_prompt:
            instruction = f"Focus Topic: {request.custom_prompt}"
            if not request.raw_content or not request.raw_content.strip():
                instruction = f"Subject/Topic for Note Generation: {request.custom_prompt}\n(No specific source text provided, generate based on your expert knowledge.)"
            messages.append(HumanMessage(content=instruction))
        
        if not (request.raw_content and request.raw_content.strip()) and not request.custom_prompt:
             return NoteGenerationResponse(markdown_content="# No Content\nPlease provide either a source document or a focus topic to generate notes.")

        try:
            return await ainvoke_llm_json(messages, NoteGenerationResponse, temperature=0.3)
        except Exception as e:
            print(f"NotesService error: {e}")
                                                                          
            try:
                llm = get_llm(temperature=0.3)
                if hasattr(llm, 'ainvoke'):
                    result = await llm.ainvoke(messages)
                else:
                    import asyncio
                    result = await asyncio.to_thread(llm.invoke, messages)
                
                content = getattr(result, "content", str(result)) or ""
                
                                                                                      
                try:
                    data = _extract_json(content)
                    if isinstance(data, dict) and "markdown_content" in data:
                        return NoteGenerationResponse(markdown_content=data["markdown_content"])
                except:
                    pass

                return NoteGenerationResponse(markdown_content=content)
            except:
                return NoteGenerationResponse(markdown_content=f"# Error\nNote generation failed: {str(e)}")
