"""Knowledge Base service: file processing, indexing."""

import logging
import os
import shutil
import uuid
from pathlib import Path

from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.embeddings.embeddings import EmbeddingService
from app.models.knowledge_base import Document, KnowledgeBase
from app.rag.chunker import TextChunker
from app.rag.document_loader import DocumentLoader
from app.rag.vector_store import vector_store_service

logger = logging.getLogger(__name__)


class KnowledgeBaseService:
    """Manage knowledge bases and document indexing."""

    def __init__(self):
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    async def create_kb(
        self, db: AsyncSession, owner_id: uuid.UUID, name: str, **kwargs
    ) -> KnowledgeBase:
        """Create a new knowledge base."""
        kb = KnowledgeBase(
            owner_id=owner_id,
            name=name,
            description=kwargs.get("description"),
            embedding_model=kwargs.get("embedding_model", settings.DEFAULT_EMBEDDING_MODEL),
            chunk_size=kwargs.get("chunk_size", settings.CHUNK_SIZE),
            chunk_overlap=kwargs.get("chunk_overlap", settings.CHUNK_OVERLAP),
        )
        db.add(kb)
        await db.flush()
        await db.refresh(kb)
        return kb

    async def delete_kb(self, db: AsyncSession, kb_id: uuid.UUID) -> None:
        """Delete a knowledge base and all its data."""
        result = await db.execute(select(KnowledgeBase).where(KnowledgeBase.id == kb_id))
        kb = result.scalar_one_or_none()
        if not kb:
            raise ValueError("Knowledge base not found")

        # Delete vectors
        await vector_store_service.delete_by_kb(str(kb_id))

        # Delete uploaded files
        kb_dir = Path(settings.UPLOAD_DIR) / str(kb_id)
        if kb_dir.exists():
            shutil.rmtree(kb_dir)

        # Delete from DB (cascade deletes documents)
        await db.delete(kb)

    async def upload_document(
        self, db: AsyncSession, kb_id: uuid.UUID, file_path: str, filename: str
    ) -> Document:
        """Upload and index a document."""
        # Create document record
        doc = Document(
            kb_id=kb_id,
            filename=filename,
            file_path=file_path,
            file_type=Path(filename).suffix.lower(),
            file_size=os.path.getsize(file_path),
            status="processing",
        )
        db.add(doc)
        await db.flush()
        await db.refresh(doc)

        # Process in background (simplified: inline processing)
        try:
            await self._process_document(db, kb_id, doc)
        except Exception as e:
            logger.error(f"Error processing document {doc.id}: {e}")
            doc.status = "error"
            doc.error_message = str(e)
            await db.flush()

        return doc

    async def _process_document(
        self, db: AsyncSession, kb_id: uuid.UUID, doc: Document
    ) -> None:
        """Process a document: load → chunk → embed → store."""
        # Get KB settings
        result = await db.execute(select(KnowledgeBase).where(KnowledgeBase.id == kb_id))
        kb = result.scalar_one()

        # Load document
        loader = DocumentLoader()
        documents = loader.load(doc.file_path)
        if not documents:
            doc.status = "error"
            doc.error_message = "No content extracted from file"
            await db.flush()
            return

        # Chunk
        chunker = TextChunker(
            chunk_size=kb.chunk_size,
            chunk_overlap=kb.chunk_overlap,
        )
        chunks = chunker.split_documents(documents)

        # Add doc_id to metadata
        for chunk in chunks:
            chunk.metadata["doc_id"] = str(doc.id)

        # Embed and store
        embedding_service = EmbeddingService(
            model=kb.embedding_model
        )
        vector_count = await vector_store_service.add_documents(
            kb_id=str(kb_id),
            documents=chunks,
            embedding_service=embedding_service,
        )

        # Update document record
        doc.chunk_count = len(chunks)
        doc.vector_count = vector_count
        doc.status = "completed"

        # Update KB stats
        kb.chunk_count += len(chunks)
        kb.vector_count += vector_count
        kb.doc_count += 1

        await db.flush()

    async def delete_document(
        self, db: AsyncSession, kb_id: uuid.UUID, doc_id: uuid.UUID
    ) -> None:
        """Delete a document and its vectors."""
        result = await db.execute(
            select(Document).where(Document.id == doc_id, Document.kb_id == kb_id)
        )
        doc = result.scalar_one_or_none()
        if not doc:
            raise ValueError("Document not found")

        # Delete vectors
        embedding_service = EmbeddingService()
        await vector_store_service.delete_by_doc(
            str(kb_id), str(doc_id), embedding_service
        )

        # Update KB stats
        result = await db.execute(select(KnowledgeBase).where(KnowledgeBase.id == kb_id))
        kb = result.scalar_one()
        kb.chunk_count = max(0, kb.chunk_count - doc.chunk_count)
        kb.vector_count = max(0, kb.vector_count - doc.vector_count)
        kb.doc_count = max(0, kb.doc_count - 1)

        # Delete file
        if os.path.exists(doc.file_path):
            os.remove(doc.file_path)

        await db.delete(doc)
        await db.flush()

    async def get_kbs(
        self, db: AsyncSession, owner_id: uuid.UUID, skip: int = 0, limit: int = 20
    ) -> list[KnowledgeBase]:
        """Get all knowledge bases for a user."""
        result = await db.execute(
            select(KnowledgeBase)
            .where(KnowledgeBase.owner_id == owner_id)
            .order_by(KnowledgeBase.created_at.desc())
            .offset(skip)
            .limit(limit)
        )
        return list(result.scalars().all())

    async def get_kb(self, db: AsyncSession, kb_id: uuid.UUID) -> KnowledgeBase:
        """Get a knowledge base by ID."""
        result = await db.execute(
            select(KnowledgeBase).where(KnowledgeBase.id == kb_id)
        )
        kb = result.scalar_one_or_none()
        if not kb:
            raise ValueError("Knowledge base not found")
        return kb

    async def get_documents(
        self, db: AsyncSession, kb_id: uuid.UUID
    ) -> list[Document]:
        """Get all documents in a knowledge base."""
        result = await db.execute(
            select(Document)
            .where(Document.kb_id == kb_id)
            .order_by(Document.created_at.desc())
        )
        return list(result.scalars().all())


kb_service = KnowledgeBaseService()
