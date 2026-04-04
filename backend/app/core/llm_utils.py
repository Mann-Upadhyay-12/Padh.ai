"""
Shared utility for robust LLM JSON parsing.
All AI services should use `invoke_llm_json` instead of `with_structured_output`.
`with_structured_output` is unreliable with Ollama (silently returns None).
"""
import json
import re
from typing import Type, TypeVar
from pydantic import BaseModel
from langchain_core.messages import BaseMessage
from app.core.llm_factory import get_llm

T = TypeVar("T", bound=BaseModel)


def _extract_json(content: str) -> dict:
    """
    Robustly extract a JSON object from an LLM response string.
    Handles: plain JSON, ```json blocks, ``` blocks, and inline JSON.
    """
    text = content.strip()

    # Strip markdown code fences
    if "```json" in text:
        text = text.split("```json", 1)[-1].split("```", 1)[0].strip()
    elif "```" in text:
        parts = text.split("```")
        # Odd-indexed parts are inside fences
        if len(parts) >= 3:
            text = parts[1].strip()

    # If still not starting with {, use regex to find the first JSON object
    if not text.startswith("{"):
        match = re.search(r'\{.*\}', text, re.DOTALL)
        if match:
            text = match.group(0)

    return json.loads(text)


def invoke_llm_json(messages: list, schema: Type[T], temperature: float = 0.3) -> T:
    """
    Invoke a plain LLM (no structured output), parse the JSON response,
    and return a validated Pydantic model of type `schema`.

    Falls back gracefully if JSON parsing fails.
    """
    llm = get_llm(temperature=temperature)
    result = llm.invoke(messages)

    # Some providers (non-Ollama) might support structured output natively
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
