"""RAG retriever with reranking."""

import logging
from typing import Optional

from langchain_core.documents import Document

from app.core.config import settings
from app.embeddings.embeddings import EmbeddingService
from app.rag.vector_store import vector_store_service

logger = logging.getLogger(__name__)


class Reranker:
    """Simple reranker using cross-encoder or keyword matching."""

    def __init__(self):
        self._model = None

    def _ensure_model(self):
        if self._model is None:
            try:
                from sentence_transformers import CrossEncoder
                self._model = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")
            except Exception:
                logger.warning("Cross-encoder not available, using fallback reranker")
                self._model = "fallback"

    def rerank(
        self, query: str, documents: list[Document], top_k: int = 5
    ) -> list[Document]:
        """Rerank documents by relevance to query."""
        if not documents:
            return []

        self._ensure_model()

        if self._model == "fallback":
            return self._fallback_rerank(query, documents, top_k)

        pairs = [(query, doc.page_content) for doc in documents]
        scores = self._model.predict(pairs)
        scored_docs = list(zip(scores, documents))
        scored_docs.sort(key=lambda x: x[0], reverse=True)
        return [doc for _, doc in scored_docs[:top_k]]

    def _fallback_rerank(
        self, query: str, documents: list[Document], top_k: int = 5
    ) -> list[Document]:
        """Fallback reranker using keyword overlap."""
        query_terms = set(query.lower().split())

        def score(doc: Document) -> float:
            content_lower = doc.page_content.lower()
            term_hits = sum(1 for t in query_terms if t in content_lower)
            return term_hits / max(len(query_terms), 1)

        scored = [(score(doc), doc) for doc in documents]
        scored.sort(key=lambda x: x[0], reverse=True)
        return [doc for _, doc in scored[:top_k]]


class HybridRetriever:
    """Hybrid retriever combining vector search with keyword search and reranking."""

    def __init__(self):
        self.reranker = Reranker()

    async def retrieve(
        self,
        kb_id: str,
        query: str,
        embedding_service: EmbeddingService,
        top_k: int = 10,
        rerank_top_k: int = 5,
        similarity_threshold: float = 0.3,
    ) -> list[dict]:
        """
        Retrieve relevant documents.

        Flow: Query → Vector Search → Filter by threshold → Rerank → Return
        """
        # Step 1: Vector search
        results = await vector_store_service.similarity_search(
            kb_id=kb_id,
            query=query,
            embedding_service=embedding_service,
            top_k=top_k,
        )

        if not results:
            return []

        # Step 2: Filter by similarity threshold
        filtered = [
            (doc, score)
            for doc, score in results
            if score >= similarity_threshold
        ]

        if not filtered:
            # If nothing passes threshold, use all results
            filtered = results

        # Step 3: Rerank
        docs = [doc for doc, _ in filtered]
        reranked = self.reranker.rerank(query, docs, top_k=rerank_top_k)

        # Step 4: Format results
        return [
            {
                "content": doc.page_content,
                "metadata": doc.metadata,
                "score": next(
                    (s for d, s in filtered if d.page_content == doc.page_content),
                    0.0,
                ),
            }
            for doc in reranked
        ]


hybrid_retriever = HybridRetriever()
