from app.core.llm_utils import invoke_llm_json
from app.schemas.ai_schemas import VideoChapterRequest, VideoChapterResponse, Chapter
from langchain_core.messages import SystemMessage, HumanMessage

class VideoService:
    def generate_chapters(self, request: VideoChapterRequest) -> VideoChapterResponse:
        system_prompt = """You are an AI Video Editor.
Segment the provided transcript into logical educational chapters.
Provide a timestamp, title, and short summary per chapter.

YOU MUST RESPOND WITH VALID JSON ONLY. Use exactly this schema:
{
  "chapters": [
    {
      "timestamp": "00:00",
      "title": "Chapter title",
      "summary": "Short summary"
    }
  ]
}
Return ONLY the JSON."""

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"Transcript:\n{request.full_transcript}")
        ]

        try:
            return invoke_llm_json(messages, VideoChapterResponse, temperature=0.1)
        except Exception as e:
            print(f"VideoService error: {e}")
            return VideoChapterResponse(chapters=[
                Chapter(timestamp="00:00", title="Full Lecture", summary=f"Chapter generation failed: {str(e)}")
            ])
