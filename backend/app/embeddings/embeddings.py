"""Embedding service using OpenAI-compatible API."""

from typing import Optional

from langchain_openai import OpenAIEmbeddings

from app.core.config import settings


class EmbeddingService:
    """Manage embedding models via OpenAI-compatible interface."""

    def __init__(
        self,
        model: str = "text-embedding-3-small",
        api_key: Optional[str] = None,
        api_base: Optional[str] = None,
    ):
        self.model = model
        self._embeddings = OpenAIEmbeddings(
            model=model,
            openai_api_key=api_key or settings.OPENAI_API_KEY,
            openai_api_base=api_base or settings.OPENAI_API_BASE,
        )

    @property
    def client(self) -> OpenAIEmbeddings:
        return self._embeddings

    async def aembed_documents(self, texts: list[str]) -> list[list[float]]:
        """Embed a list of documents."""
        return await self._embeddings.aembed_documents(texts)

    async def aembed_query(self, text: str) -> list[float]:
        """Embed a single query."""
        return await self._embeddings.aembed_query(text)

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        """Synchronous embed for documents."""
        return self._embeddings.embed_documents(texts)

    def embed_query(self, text: str) -> list[float]:
        """Synchronous embed for a query."""
        return self._embeddings.embed_query(text)
