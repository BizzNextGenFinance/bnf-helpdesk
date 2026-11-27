"""Quick test script for LLM client"""
import asyncio
from dotenv import load_dotenv
load_dotenv()

from app.services.llm_client import get_llm_client, reset_llm_client
from app.schemas.llm import Message


async def test():
    print("Testing LLM Client...")
    print("=" * 50)

    reset_llm_client()
    client = get_llm_client()

    # Health check
    health = await client.health_check()
    print(f"Model: {health['model']}")
    print(f"Status: {health['status']}")

    if health['status'] == 'connected':
        print(f"Latency: {health['latency_ms']}ms")

        # Quick chat test
        print("\nChat test:")
        response = await client.chat(
            messages=[Message(role="user", content="Say hello in 5 words")],
            max_tokens=20
        )
        print(f"Response: {response.content}")
        print(f"Tokens: {response.input_tokens}/{response.output_tokens}")
    else:
        print(f"Error: {health.get('error', 'Unknown')}")


if __name__ == "__main__":
    asyncio.run(test())
