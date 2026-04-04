from app.core.llm_utils import invoke_llm_json
from app.schemas.ai_schemas import WhatNextRequest, WhatNextResponse
from langchain_core.messages import SystemMessage, HumanMessage

class RecommendationService:
    def get_recommendation(self, request: WhatNextRequest) -> WhatNextResponse:
        system_prompt = f"""You are an AI Study Strategist.
Based on the student's mastery data and available topics, recommend which topic they should prioritize next.
Prioritize topics with lower mastery scores to fill knowledge gaps.
Available Topics: {request.available_topics}

YOU MUST RESPOND WITH VALID JSON ONLY. Use exactly this schema:
{{"recommendation": "Topic Name", "reason": "concise explanation"}}
Return ONLY the JSON."""

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"Student Mastery:\n{request.course_mastery}")
        ]

        try:
            return invoke_llm_json(messages, WhatNextResponse, temperature=0.7)
        except Exception as e:
            print(f"RecommendationService error: {e}")
            return WhatNextResponse(
                recommendation="Review your weakest topic",
                reason=f"Recommendation engine error: {str(e)}"
            )
