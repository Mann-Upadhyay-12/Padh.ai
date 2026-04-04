from app.core.llm_utils import invoke_llm_json
from app.schemas.ai_schemas import EvaluateAnswerRequest, EvaluatorFeedback
from langchain_core.messages import SystemMessage, HumanMessage

class EvaluatorService:
    def evaluate(self, request: EvaluateAnswerRequest) -> EvaluatorFeedback:
        user_context_str = f"User context: {request.user_details}\n" if request.user_details else ""

        system_prompt = f"""You are an expert AI Examiner grading a student's answer.
{user_context_str}
Grade the student's answer against the marking scheme. Score 0-100 based on coverage of expected points.
Provide constructive feedback and list what the student missed.

YOU MUST RESPOND WITH VALID JSON ONLY. Use exactly this schema:
{{
  "score_percentage": 0 to 100,
  "feedback": "constructive feedback string",
  "missing_points": ["point 1", "point 2"]
}}
Return ONLY the JSON."""

        user_message = f"""Question: {request.question}
Marking Scheme: {request.marking_scheme}

Student Answer: {request.student_answer}"""

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_message)
        ]

        try:
            return invoke_llm_json(messages, EvaluatorFeedback, temperature=0.1)
        except Exception as e:
            print(f"EvaluatorService error: {e}")
            return EvaluatorFeedback(
                score_percentage=0.0,
                feedback=f"Evaluation unavailable: {str(e)}",
                missing_points=[]
            )
