"""Model configuration endpoints."""

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_admin_user, get_current_user
from app.database.connection import get_db
from app.models.model_config import ModelConfig
from app.models.user import User
from app.schemas.model_config import (
    ModelConfigCreate,
    ModelConfigUpdate,
    ModelConfigResponse,
)

router = APIRouter(prefix="/models", tags=["Models"])


@router.get("", response_model=list[ModelConfigResponse])
async def list_models(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all active model configurations."""
    result = await db.execute(
        select(ModelConfig)
        .where(ModelConfig.is_active == True)
        .order_by(ModelConfig.is_default.desc(), ModelConfig.name)
    )
    models = list(result.scalars().all())
    return [ModelConfigResponse.model_validate(m) for m in models]


@router.post("", response_model=ModelConfigResponse, status_code=status.HTTP_201_CREATED)
async def create_model(
    data: ModelConfigCreate,
    current_user: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a model configuration (admin only)."""
    # If setting as default, unset other defaults
    if data.is_default:
        result = await db.execute(
            select(ModelConfig).where(ModelConfig.is_default == True)
        )
        for m in result.scalars().all():
            m.is_default = False

    model = ModelConfig(**data.model_dump())
    db.add(model)
    await db.flush()
    await db.refresh(model)
    return ModelConfigResponse.model_validate(model)


@router.put("/{model_id}", response_model=ModelConfigResponse)
async def update_model(
    model_id: uuid.UUID,
    data: ModelConfigUpdate,
    current_user: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a model configuration (admin only)."""
    result = await db.execute(
        select(ModelConfig).where(ModelConfig.id == model_id)
    )
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")

    update_data = data.model_dump(exclude_unset=True)

    # If setting as default, unset other defaults
    if update_data.get("is_default"):
        others = await db.execute(
            select(ModelConfig).where(
                ModelConfig.is_default == True, ModelConfig.id != model_id
            )
        )
        for m in others.scalars().all():
            m.is_default = False

    for field, value in update_data.items():
        setattr(model, field, value)

    await db.flush()
    await db.refresh(model)
    return ModelConfigResponse.model_validate(model)


@router.delete("/{model_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_model(
    model_id: uuid.UUID,
    current_user: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a model configuration (admin only)."""
    result = await db.execute(
        select(ModelConfig).where(ModelConfig.id == model_id)
    )
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    await db.delete(model)
