import json
from app.core.llm_utils import invoke_llm_json
from app.schemas.ai_schemas import FlashcardCheckRequest, FlashcardCheckResponse, FlashcardsGenRequest, FlashcardsGenResponse, FlashcardGenItem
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

    def generate_flashcards(self, request: FlashcardsGenRequest) -> FlashcardsGenResponse:
        system_prompt = f"""You are an AI Study Assistant.
Generate exactly {request.count} flashcards for the topic provided by the user. Ensure facts heavily reference the provided Source Context if available.

YOU MUST RESPOND WITH VALID JSON ONLY. Use exactly this schema:
{{
  "cards": [
    {{
      "front": "The question or concept",
      "back": "The answer or definition"
    }}
  ]
}}
Return ONLY the JSON. No other text."""

        content_msg = f"Topic: {request.topic}"
        if getattr(request, "source_context", None):
            content_msg += f"\n\nSource Context:\n{request.source_context}"

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=content_msg)
        ]

        try:
            return invoke_llm_json(messages, FlashcardsGenResponse, temperature=0.6)
        except Exception as e:
            print(f"FlashcardService generation error: {e}")
            return FlashcardsGenResponse(cards=[
                FlashcardGenItem(front="Error generating flashcards", back=f"Could not reach AI provider: {str(e)}")
            ])
