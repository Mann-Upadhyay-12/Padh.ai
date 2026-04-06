from app.core.llm_utils import invoke_llm_json
from app.schemas.ai_schemas import QuestionRequest, QuestionsResponse, QuestionItem
from langchain_core.messages import SystemMessage, HumanMessage

class QuestionService:
    def generate_questions(self, request: QuestionRequest) -> QuestionsResponse:
        config = request.config

        system_prompt = f"""You are an expert Educational Assessment Generator.
Create exactly {config.count} questions based on the source material.
Target difficulty: {config.difficulty_target} (0.0=very easy, 1.0=extremely hard).
Student mastery data: {config.student_mastery}
"""
        if config.teacher_instructions:
            system_prompt += f"Teacher instructions: {config.teacher_instructions}\n"

        system_prompt += """
For subjective questions, include 'marking_criteria'.
YOU MUST RESPOND WITH VALID JSON ONLY. Use exactly this schema:
{
  "questions": [
    {
      "type": "objective",
      "question": "string",
      "options": ["A", "B", "C", "D"],
      "correct_index": 0,
      "explanation": "string",
      "marking_criteria": null
    }
  ]
}
Return ONLY the JSON."""

        content_msg = f"Source material:\n{request.source_material}"
        if getattr(request, "source_context", None):
            content_msg += f"\n\nAdditional Reference Document Context:\n{request.source_context}"

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=content_msg)
        ]

        try:
            return invoke_llm_json(messages, QuestionsResponse, temperature=0.4)
        except Exception as e:
            print(f"QuestionService error: {e}")
            return QuestionsResponse(questions=[
                QuestionItem(
                    type="subjective",
                    question="Question generation encountered an error. Please try again.",
                    explanation=str(e)
                )
            ])
