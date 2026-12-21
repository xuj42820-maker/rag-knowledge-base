"""ChromaDB vector store service."""

import logging
from typing import Optional

import chromadb
from chromadb.config import Settings as ChromaSettings
from langchain_chroma import Chroma
from langchain_core.documents import Document

from app.core.config import settings
from app.embeddings.embeddings import EmbeddingService

logger = logging.getLogger(__name__)


class VectorStoreService:
    """Manage ChromaDB vector stores per knowledge base."""

    def __init__(self):
        self._client = None

    @property
    def client(self):
        """Lazy-initialize ChromaDB client."""
        if self._client is None:
            self._client = chromadb.HttpClient(
                host=settings.CHROMA_HOST,
                port=settings.CHROMA_PORT,
                settings=ChromaSettings(anonymized_telemetry=False),
            )
        return self._client

    def _get_collection_name(self, kb_id: str) -> str:
        return f"{settings.CHROMA_COLLECTION_PREFIX}{kb_id}"

    def get_langchain_store(
        self, kb_id: str, embedding_service: EmbeddingService
    ) -> Chroma:
        """Get a LangChain Chroma instance for a knowledge base."""
        collection_name = self._get_collection_name(str(kb_id))
        return Chroma(
            client=self.client,
            collection_name=collection_name,
            embedding_function=embedding_service.client,
        )

    async def add_documents(
        self,
        kb_id: str,
        documents: list[Document],
        embedding_service: EmbeddingService,
    ) -> int:
        """Add documents to a knowledge base vector store."""
        store = self.get_langchain_store(kb_id, embedding_service)
        ids = [f"{kb_id}_chunk_{i}" for i in range(len(documents))]
        store.add_documents(documents, ids=ids)
        logger.info(f"Added {len(documents)} chunks to KB {kb_id}")
        return len(documents)

    async def delete_by_kb(self, kb_id: str) -> None:
        """Delete all vectors for a knowledge base."""
        collection_name = self._get_collection_name(str(kb_id))
        try:
            self.client.delete_collection(collection_name)
            logger.info(f"Deleted collection for KB {kb_id}")
        except Exception as e:
            logger.warning(f"Error deleting collection for KB {kb_id}: {e}")

    async def delete_by_doc(
        self, kb_id: str, doc_id: str, embedding_service: EmbeddingService
    ) -> None:
        """Delete vectors for a specific document."""
        store = self.get_langchain_store(kb_id, embedding_service)
        collection = store._collection
        results = collection.get(where={"doc_id": str(doc_id)})
        if results and results["ids"]:
            collection.delete(ids=results["ids"])
            logger.info(f"Deleted {len(results['ids'])} chunks for doc {doc_id}")

    async def similarity_search(
        self,
        kb_id: str,
        query: str,
        embedding_service: EmbeddingService,
        top_k: int = 10,
    ) -> list[tuple[Document, float]]:
        """Search for similar documents."""
        store = self.get_langchain_store(kb_id, embedding_service)
        results = store.similarity_search_with_relevance_scores(query, k=top_k)
        return results

    def get_collection_stats(self, kb_id: str) -> dict:
        """Get collection statistics."""
        collection_name = self._get_collection_name(str(kb_id))
        try:
            collection = self.client.get_collection(collection_name)
            return {
                "vector_count": collection.count(),
                "collection_name": collection_name,
            }
        except Exception:
            return {"vector_count": 0, "collection_name": collection_name}


vector_store_service = VectorStoreService()
