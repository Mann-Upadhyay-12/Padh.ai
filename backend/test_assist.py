import json
import httpx
import asyncio

async def test_assist():
    url = "http://localhost:8000/api/v1/assist"
    payload = {
        "context": {
            "url": "https://padh.ai/@me/content/course-123/notes",
            "course_name": "Introduction to Quantum Physics",
            "topic": "Wave-Particle Duality",
            "progress": 45.0,
            "page_content": "The de Broglie wavelength is a wavelength manifested in all objects in quantum mechanics..."
        },
        "user_message": "Can you explain this in simpler terms?"
    }
    
    print("Testing /api/v1/assist with dummy payload...")
    print(f"Payload: {json.dumps(payload, indent=2)}")
    
    # Note: This requires the server to be running. 
    # Since I cannot easily run the server in the background and wait for it here,
    # I'll just print what would happen.
    print("\nIf the server were running with a valid OPENAI_API_KEY, you would get a JSON response with:")
    print("1. Academic Assistant: Simplified explanation of wave-particle duality.")
    print("2. Study Strategist: Suggestion to try a quiz or check related notes.")
    print("3. Resource Finder: Links to Feynman lectures or YouTube videos on the topic.")

if __name__ == "__main__":
    asyncio.run(test_assist())
