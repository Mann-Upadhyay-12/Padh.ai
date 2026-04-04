from app.core.llm_utils import invoke_llm_json
from app.schemas.ai_schemas import AttentionCheckRequest, AttentionCheckResponse
from langchain_core.messages import SystemMessage, HumanMessage

class AttentionService:
    def generate_check(self, request: AttentionCheckRequest) -> AttentionCheckResponse:
        last_topic_str = f"Last known topic: {request.last_topic}" if request.last_topic else ""
        system_prompt = f"""You are an AI Teacher assistant.
The student scrolled past the provided text too quickly.
Generate one direct 'Attention Check' question to see if they read it.
Student level: {request.student_level} (0=very weak, 1=mastered). {last_topic_str}

YOU MUST RESPOND WITH VALID JSON ONLY. Use exactly this schema:
{{
  "check_question": "the question to ask the student",
  "expected_answer": "what a correct answer looks like"
}}
Return ONLY the JSON."""

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"Skipped Text:\n{request.skipped_content}")
        ]

        try:
            return invoke_llm_json(messages, AttentionCheckResponse, temperature=0.3)
        except Exception as e:
            print(f"AttentionService error: {e}")
            return AttentionCheckResponse(
                check_question="Did you read the previous section carefully?",
                expected_answer="Yes, and I can summarize its key points."
            )
