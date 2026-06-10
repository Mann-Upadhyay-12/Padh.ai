\
\
\
\
   
import json
import re
from typing import Type, TypeVar
from pydantic import BaseModel
from langchain_core.messages import BaseMessage
from app.core.llm_factory import get_llm

T = TypeVar("T", bound=BaseModel)


def _extract_json(content: str) -> dict:
\
\
\
       
    text = content.strip()

                                
    if "```json" in text:
        text = text.split("```json", 1)[-1].split("```", 1)[0].strip()
    elif "```" in text:
        parts = text.split("```")
                                             
        if len(parts) >= 3:
            text = parts[1].strip()

                                                                           
    if not text.startswith("{"):
        match = re.search(r'\{.*\}', text, re.DOTALL)
        if match:
            text = match.group(0)

    return json.loads(text)


def invoke_llm_json(messages: list, schema: Type[T], temperature: float = 0.3) -> T:
\
\
\
\
\
       
    llm = get_llm(temperature=temperature)
    result = llm.invoke(messages)

                                                                          
    if isinstance(result, schema):
        return result

    content = getattr(result, "content", None)
    if content is None:
        content = str(result) if result is not None else ""

    content = content.strip()
    if not content or content == "None":
        raise ValueError("LLM returned empty or None content")

    data = _extract_json(content)
    return schema(**data)


async def ainvoke_llm_json(messages: list, schema: Type[T], temperature: float = 0.3) -> T:
\
\
       
    llm = get_llm(temperature=temperature)
    
    if hasattr(llm, 'ainvoke'):
        result = await llm.ainvoke(messages)
    else:
                                                                          
        import asyncio
        result = await asyncio.to_thread(llm.invoke, messages)

    if isinstance(result, schema):
        return result

    content = getattr(result, "content", None)
    if content is None:
        content = str(result) if result is not None else ""

    content = content.strip()
    if not content or content == "None":
        raise ValueError("LLM returned empty or None content")

    data = _extract_json(content)
    return schema(**data)
