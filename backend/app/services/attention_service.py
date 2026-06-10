import random
from sqlalchemy import select, func
from app.core.llm_utils import invoke_llm_json, get_llm
from app.core.database import AsyncSessionLocal
from app.models.question import Question
from app.schemas.ai_schemas import AttentionCheckRequest, AttentionCheckResponse
from langchain_core.messages import SystemMessage, HumanMessage

class AttentionService:
    async def generate_check(self, request: AttentionCheckRequest) -> AttentionCheckResponse:
                                                                                    
        if request.document_id:
            try:
                async with AsyncSessionLocal() as db:
                                                                         
                    stmt = select(Question).where(
                        Question.document_id == request.document_id,
                        Question.question_type == 'objective'
                    ).order_by(func.random()).limit(1)
                    
                    result = await db.execute(stmt)
                    q = result.scalar_one_or_none()
                    
                    if q:
                                                          
                                                                                             
                        options_str = ""
                        if q.options:
                            options_str = "\n" + "\n".join([f"- {opt}" for opt in q.options])
                            
                        return AttentionCheckResponse(
                            check_question=f"{q.question_text}{options_str}",
                            expected_answer=str(q.correct_answer)
                        )
            except Exception as e:
                print(f"Error fetching canonical question for attention check: {str(e)}")

                                                                                     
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
            print(f"AttentionService generation error: {e}")
            return AttentionCheckResponse(
                check_question="Did you read the previous section carefully?",
                expected_answer="Yes, and I can summarize its key points."
            )
