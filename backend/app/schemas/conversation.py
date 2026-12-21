"""Conversation schemas."""

import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class ConversationCreate(BaseModel):
    title: Optional[str] = "New Conversation"
    model_id: Optional[str] = None
    system_prompt: Optional[str] = None
    kb_id: Optional[uuid.UUID] = None


class ConversationUpdate(BaseModel):
    title: Optional[str] = None
    model_id: Optional[str] = None
    system_prompt: Optional[str] = None
    kb_id: Optional[uuid.UUID] = None


class MessageCreate(BaseModel):
    role: str
    content: str


class MessageResponse(BaseModel):
    id: uuid.UUID
    role: str
    content: str
    model: Optional[str] = None
    token_count: Optional[int] = None
    metadata_: Optional[dict] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ConversationResponse(BaseModel):
    id: uuid.UUID
    title: str
    model_id: Optional[str] = None
    system_prompt: Optional[str] = None
    kb_id: Optional[uuid.UUID] = None
    created_at: datetime
    updated_at: datetime
    message_count: Optional[int] = 0

    model_config = {"from_attributes": True}


class ConversationDetail(ConversationResponse):
    messages: list[MessageResponse] = []


class ChatRequest(BaseModel):
    conversation_id: Optional[uuid.UUID] = None
    message: str
    model_id: Optional[str] = None
    kb_id: Optional[uuid.UUID] = None
    system_prompt: Optional[str] = None
    stream: bool = True
