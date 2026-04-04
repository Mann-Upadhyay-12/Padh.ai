from app.agents.base import BaseAgent
from app.schemas.context import ContextData, AgentResponse
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from pydantic import BaseModel, Field
from typing import List, Optional

class AgentResult(BaseModel):
    thinking: Optional[str] = Field(None, description="Internal step-by-step reasoning or thought process")
    message: Optional[str] = Field(None, description="The main response from the agent")
    suggestions: List[str] = Field(default_factory=list, description="A list of 2-3 follow-up actions or questions")

class AcademicAssistant(BaseAgent):
    def __init__(self):
        super().__init__(
            name="Academic Assistant",
            role_description="You are an expert tutor and academic assistant. Your goal is to explain concepts and answer questions based on the user's current context."
        )
        self.parser = JsonOutputParser(pydantic_object=AgentResult)

    async def run(self, context: ContextData, user_message: Optional[str] = None) -> AgentResponse:
        context_str = self._get_context_str(context)
        
        prompt = ChatPromptTemplate.from_template(
            "You are {name}. {role_description}\n\n"
            "INSTRUCTIONS:\n"
            "1. Analyze the user's message and the provided context.\n"
            "2. Provide your response strictly in JSON format.\n"
            "3. Do NOT output the schema itself, only the data.\n\n"
            "JSON STRUCTURE:\n"
            "{{\n"
            "  \"thinking\": \"your reasoning here\",\n"
            "  \"message\": \"your final response here\",\n"
            "  \"suggestions\": [\"suggestion 1\", \"suggestion 2\"]\n"
            "}}\n\n"
            "CURRENT SCREEN CONTEXT:\n{context}\n\n"
            "USER MESSAGE: {user_message}\n\n"
            "Final JSON response:"
        )
        
        chain = prompt | self.llm | self.parser
        
        try:
            print(f"Running {self.name}...")
            result = await chain.ainvoke({
                "name": self.name,
                "role_description": self.role_description,
                "context": context_str,
                "user_message": user_message or "What should I focus on right now?",
                "format_instructions": self.parser.get_format_instructions()
            })
            print(f"{self.name} raw result: {result}")
            
            return AgentResponse(
                agent_name=self.name,
                message=result.get("message") or "I'm sorry, I couldn't generate a proper response.",
                thinking=result.get("thinking"),
                suggestions=result.get("suggestions") or []
            )
        except Exception as e:
            print(f"Error in {self.name}: {str(e)}")
            return AgentResponse(
                agent_name=self.name,
                message=f"I encountered an error while processing your request: {str(e)}",
                thinking="Error occurred during processing.",
                suggestions=[]
            )
