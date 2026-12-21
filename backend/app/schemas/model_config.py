"""Model config and Prompt template schemas."""

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class ModelConfigCreate(BaseModel):
    name: str
    provider: str
    model_id: str
    api_key: str
    api_base: str
    max_tokens: int = 4096
    temperature: float = 0.7
    top_p: float = 1.0
    is_default: bool = False
    config: Optional[dict] = None


class ModelConfigUpdate(BaseModel):
    name: Optional[str] = None
    api_key: Optional[str] = None
    api_base: Optional[str] = None
    max_tokens: Optional[int] = None
    temperature: Optional[float] = None
    top_p: Optional[float] = None
    is_default: Optional[bool] = None
    is_active: Optional[bool] = None


class ModelConfigResponse(BaseModel):
    id: uuid.UUID
    name: str
    provider: str
    model_id: str
    api_base: str
    max_tokens: int
    temperature: float
    top_p: float
    is_default: bool
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class PromptTemplateCreate(BaseModel):
    name: str
    description: Optional[str] = None
    content: str
    variables: Optional[list[str]] = None
    category: str = "general"
    is_system: bool = False
    is_default: bool = False


class PromptTemplateUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    content: Optional[str] = None
    variables: Optional[list[str]] = None
    category: Optional[str] = None
    is_default: Optional[bool] = None


class PromptTemplateResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: Optional[str] = None
    content: str
    variables: Optional[list[str]] = None
    category: str
    is_system: bool
    is_default: bool
    created_at: datetime

    model_config = {"from_attributes": True}
