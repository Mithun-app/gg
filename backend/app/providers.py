"""Provider contracts; deterministic mock is the safe default."""

import hashlib
from typing import Protocol


class LLMProvider(Protocol):
    """Text/vision extraction contract for a future provider adapter."""

    async def extract(self, text: str) -> dict[str, object]: ...


class EmbeddingProvider(Protocol):
    """Embedding contract for reranking a prefiltered shortlist."""

    async def embed(self, text: str) -> list[float]: ...


class MockProvider:
    """No-network provider used for reliable local development."""

    async def extract(self, text: str) -> dict[str, object]:
        """Return a conservative schema-shaped extraction."""
        return {"public_description": text[:240], "confidence": 0.5, "hidden_verification_clues": []}

    async def embed(self, text: str) -> list[float]:
        """Return a tiny normalized hashed-term vector."""
        vector = [0.0] * 64
        for token in text.casefold().split():
            index = int.from_bytes(hashlib.sha256(token.encode()).digest()[:2], "big") % len(vector)
            vector[index] += 1.0
        magnitude = sum(value * value for value in vector) ** 0.5 or 1.0
        return [value / magnitude for value in vector]
