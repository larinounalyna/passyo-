import asyncio
from gradio_client import Client

from core.config import settings

# Lazily-created, cached Gradio client (one per process).
# Using gradio_client instead of raw requests.post() because Gradio Spaces
# (v4/v5+) no longer expose a simple POST endpoint at a fixed path like
# "/chatbot" — they use a queue + event-stream protocol under
# "/gradio_api/call/...". gradio_client handles that negotiation for us
# regardless of the Space's Gradio version.
_client: Client | None = None


def _get_client() -> Client:
    global _client
    if _client is None:
        _client = Client(
            settings.hf_space_id,
            hf_token=settings.hf_token or None,
        )
    return _client


async def generate_rag_response(
    db,
    session_id,
    message: str,
    history
) -> str:
    try:
        client = await asyncio.to_thread(_get_client)

        # client.predict is blocking, so run it off the event loop.
        result = await asyncio.to_thread(client.predict, message, api_name="/ask")
        return result

    except Exception as e:
        return f"Error contacting AI model: {str(e)}"