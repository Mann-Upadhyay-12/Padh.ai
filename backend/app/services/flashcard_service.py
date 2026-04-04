import json
from app.core.llm_utils import invoke_llm_json
from app.schemas.ai_schemas import FlashcardCheckRequest, FlashcardCheckResponse
from langchain_core.messages import SystemMessage, HumanMessage

class FlashcardService:
    def verify_flashcard(self, request: FlashcardCheckRequest) -> FlashcardCheckResponse:
        system_prompt = """You are an AI semantic grader evaluating a self-typed flashcard answer.
Determine if the student's typed answer conveys the same core factual concept as the 'Actual Answer'.

YOU MUST RESPOND WITH VALID JSON ONLY. Use exactly this schema:
{
  "is_correct": true or false,
  "accuracy_score": 0.0 to 1.0,
  "feedback": "brief constructive feedback string"
}
Return ONLY the JSON. No other text."""

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"Actual Correct Answer: {request.actual_answer}\n\nStudent Typed Answer: {request.student_typed_answer}")
        ]

        try:
            return invoke_llm_json(messages, FlashcardCheckResponse, temperature=0.2)
        except Exception as e:
            print(f"FlashcardService error: {e}")
            # Fallback: try a simpler partial-match check
            student = request.student_typed_answer.lower().strip()
            actual = request.actual_answer.lower().strip()
            common_words = set(student.split()) & set(actual.split())
            score = len(common_words) / max(len(actual.split()), 1)
            score = min(round(score, 2), 1.0)
            is_correct = score >= 0.6
            return FlashcardCheckResponse(
                is_correct=is_correct,
                accuracy_score=score,
                feedback="AI grading unavailable — scored by keyword overlap." if not is_correct else "Good match based on keyword overlap."
            )
