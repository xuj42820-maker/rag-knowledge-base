"""Knowledge Base API endpoints."""

import os
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import settings
from app.database.connection import get_db
from app.models.knowledge_base import KnowledgeBase, Document
from app.models.user import User
from app.schemas.knowledge_base import (
    KBCreate,
    KBUpdate,
    KBResponse,
    KBDetail,
    DocumentResponse,
)
from app.services.kb_service import kb_service

router = APIRouter(prefix="/knowledge-bases", tags=["Knowledge Base"])


@router.get("", response_model=list[KBResponse])
async def list_knowledge_bases(
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all knowledge bases for the current user."""
    kbs = await kb_service.get_kbs(db, current_user.id, skip=skip, limit=limit)
    return [KBResponse.model_validate(kb) for kb in kbs]


@router.post("", response_model=KBResponse, status_code=status.HTTP_201_CREATED)
async def create_knowledge_base(
    data: KBCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new knowledge base."""
    kb = await kb_service.create_kb(
        db,
        owner_id=current_user.id,
        name=data.name,
        description=data.description,
        embedding_model=data.embedding_model,
        chunk_size=data.chunk_size,
        chunk_overlap=data.chunk_overlap,
    )
    return KBResponse.model_validate(kb)


@router.get("/{kb_id}", response_model=KBDetail)
async def get_knowledge_base(
    kb_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get knowledge base details with documents."""
    kb = await kb_service.get_kb(db, kb_id)
    if kb.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Access denied")

    docs = await kb_service.get_documents(db, kb_id)
    detail = KBDetail.model_validate(kb)
    detail.documents = [DocumentResponse.model_validate(d) for d in docs]
    return detail


@router.put("/{kb_id}", response_model=KBResponse)
async def update_knowledge_base(
    kb_id: uuid.UUID,
    data: KBUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a knowledge base."""
    result = await db.execute(
        select(KnowledgeBase).where(KnowledgeBase.id == kb_id)
    )
    kb = result.scalar_one_or_none()
    if not kb:
        raise HTTPException(status_code=404, detail="Knowledge base not found")
    if kb.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Access denied")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(kb, field, value)

    await db.flush()
    await db.refresh(kb)
    return KBResponse.model_validate(kb)


@router.delete("/{kb_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_knowledge_base(
    kb_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a knowledge base and all its data."""
    kb = await kb_service.get_kb(db, kb_id)
    if kb.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Access denied")

    await kb_service.delete_kb(db, kb_id)


# ---- Document management ----

@router.post("/{kb_id}/documents", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    kb_id: uuid.UUID,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload a document to a knowledge base."""
    # Verify access
    kb = await kb_service.get_kb(db, kb_id)
    if kb.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Access denied")

    # Validate file type
    ext = Path(file.filename).suffix.lower()
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {ext}. Allowed: {settings.ALLOWED_EXTENSIONS}",
        )

    # Save file
    kb_dir = Path(settings.UPLOAD_DIR) / str(kb_id)
    os.makedirs(kb_dir, exist_ok=True)

    file_path = kb_dir / f"{uuid.uuid4()}{ext}"
    content = await file.read()

    if len(content) > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large")

    with open(file_path, "wb") as f:
        f.write(content)

    # Process document
    doc = await kb_service.upload_document(
        db, kb_id, str(file_path), file.filename
    )
    return DocumentResponse.model_validate(doc)


@router.delete("/{kb_id}/documents/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    kb_id: uuid.UUID,
    doc_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a document from a knowledge base."""
    kb = await kb_service.get_kb(db, kb_id)
    if kb.owner_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Access denied")

    await kb_service.delete_document(db, kb_id, doc_id)
