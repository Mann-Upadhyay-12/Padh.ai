import json
from app.core.llm_utils import invoke_llm_json
from app.schemas.ai_schemas import MindMapGenRequest, MindMapGenResponse, MindMapNode
from langchain_core.messages import SystemMessage, HumanMessage

class MindMapService:
    def generate_mindmap(self, request: MindMapGenRequest) -> MindMapGenResponse:
        system_prompt = """You are an AI Mind Map generator.
Organize the requested topic into a structured mind map hierarchy with about 5-8 nodes.
The first node should always be the central root concept with a null parentId.
Assign arbitrary but reasonable x and y coordinates (between 50 and 600) so they spread out.

YOU MUST RESPOND WITH VALID JSON ONLY. Use exactly this schema:
{
  "nodes": [
    {
      "id": "unique_string_id",
      "text": "Name of node",
      "x": 300.0,
      "y": 200.0,
      "parentId": "id_of_parent_node_or_null",
      "description": "A 1-2 sentence detailed explanation of this concept and how it relates to the broader map."
    }
  ]
}
Return ONLY the JSON. No other text."""

        content_msg = f"Topic: {request.topic}"
        if getattr(request, "source_context", None):
            content_msg += f"\n\nSource Context to firmly rely on:\n{request.source_context}"

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=content_msg)
        ]

        try:
            return invoke_llm_json(messages, MindMapGenResponse, temperature=0.5)
        except Exception as e:
            print(f"MindMapService generation error: {e}")
            return MindMapGenResponse(nodes=[
                MindMapNode(id="1", text=f"Error generating mind map: {str(e)}", x=400, y=250, parentId=None)
            ])
