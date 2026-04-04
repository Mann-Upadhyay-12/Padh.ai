from app.agents.base import BaseAgent
from app.schemas.context import ContextData, AgentResponse
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from pydantic import BaseModel, Field
from typing import List, Optional

class AgentResult(BaseModel):
    thinking: Optional[str] = Field(None, description="Internal reasoning about which resources would be most helpful")
    message: Optional[str] = Field(None, description="The description of found resources")
    suggestions: List[str] = Field(default_factory=list, description="A list of 2-3 specific resource names or links")

class ResourceFinder(BaseAgent):
    def __init__(self):
        super().__init__(
            name="Resource Finder",
            role_description="You are a librarian and resource scout. Your goal is to suggest related learning materials, external links, or internal resources based on the user's current context."
        )
        self.parser = JsonOutputParser(pydantic_object=AgentResult)

    async def run(self, context: ContextData, user_message: Optional[str] = None) -> AgentResponse:
        context_str = self._get_context_str(context)
        
        prompt = ChatPromptTemplate.from_template(
            "You are {name}. {role_description}\n\n"
            "INSTRUCTIONS:\n"
            "1. Analyze the context and suggest relevant resources.\n"
            "2. Provide your response strictly in JSON format.\n"
            "3. Do NOT output the schema itself, only the data.\n\n"
            "JSON STRUCTURE:\n"
            "{{\n"
            "  \"thinking\": \"your reasoning here\",\n"
            "  \"message\": \"your description of resources here\",\n"
            "  \"suggestions\": [\"resource 1 link/name\", \"resource 2 link/name\"]\n"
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
                "user_message": user_message or "What else should I read?",
                "format_instructions": self.parser.get_format_instructions()
            })
            print(f"{self.name} raw result: {result}")
            
            return AgentResponse(
                agent_name=self.name,
                message=result.get("message") or "I couldn't find specific resources for this context.",
                thinking=result.get("thinking"),
                suggestions=result.get("suggestions") or []
            )
        except Exception as e:
            print(f"Error in {self.name}: {str(e)}")
            return AgentResponse(
                agent_name=self.name,
                message=f"I encountered an error while searching for resources: {str(e)}",
                thinking="Error occurred during resource search.",
                suggestions=[]
            )
