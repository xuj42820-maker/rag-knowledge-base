"""Chat endpoints with streaming support."""

import json
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.database.connection import get_db
from app.models.conversation import Conversation, Message
from app.models.user import User
from app.schemas.conversation import (
    ChatRequest,
    ConversationCreate,
    ConversationResponse,
    ConversationUpdate,
    ConversationDetail,
    MessageResponse,
)
from app.services.chat_service import chat_service

router = APIRouter(prefix="/chat", tags=["Chat"])


@router.post("/completions")
async def chat_completions(
    data: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Send a chat message, optionally with RAG context."""
    # Get or create conversation
    if data.conversation_id:
        result = await db.execute(
            select(Conversation).where(
                Conversation.id == data.conversation_id,
                Conversation.user_id == current_user.id,
            )
        )
        conversation = result.scalar_one_or_none()
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")
    else:
        conversation = Conversation(
            user_id=current_user.id,
            title=data.message[:100] if data.message else "New Conversation",
            model_id=data.model_id,
            system_prompt=data.system_prompt,
            kb_id=data.kb_id,
        )
        db.add(conversation)
        await db.flush()
        await db.refresh(conversation)

    # Update conversation settings if provided
    if data.model_id:
        conversation.model_id = data.model_id
    if data.kb_id:
        conversation.kb_id = data.kb_id
    if data.system_prompt:
        conversation.system_prompt = data.system_prompt

    await db.flush()

    conv_id = conversation.id
    model_id = data.model_id or conversation.model_id
    kb_id = str(data.kb_id or conversation.kb_id) if (data.kb_id or conversation.kb_id) else None
    system_prompt = data.system_prompt or conversation.system_prompt

    if data.stream:
        async def generate():
            full_response = ""
            try:
                async for token in chat_service.chat_stream(
                    db=db,
                    conversation_id=conv_id,
                    user_message=data.message,
                    model_id=model_id,
                    kb_id=kb_id,
                    system_prompt=system_prompt,
                ):
                    full_response += token
                    yield f"data: {json.dumps({'content': token, 'conversation_id': str(conv_id)})}\n\n"

                # Save messages after streaming completes
                await chat_service.save_messages(
                    db=db,
                    conversation_id=conv_id,
                    user_message=data.message,
                    assistant_message=full_response,
                    model=model_id,
                )
                yield f"data: {json.dumps({'done': True, 'conversation_id': str(conv_id)})}\n\n"
            except Exception as e:
                yield f"data: {json.dumps({'error': str(e)})}\n\n"

        return StreamingResponse(
            generate(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",
            },
        )
    else:
        response = await chat_service.chat(
            db=db,
            conversation_id=conv_id,
            user_message=data.message,
            model_id=model_id,
            kb_id=kb_id,
            system_prompt=system_prompt,
        )
        await chat_service.save_messages(
            db=db,
            conversation_id=conv_id,
            user_message=data.message,
            assistant_message=response,
            model=model_id,
        )
        return {
            "content": response,
            "conversation_id": str(conv_id),
        }


# ---- Conversation management ----

@router.get("/conversations", response_model=list[ConversationResponse])
async def list_conversations(
    skip: int = 0,
    limit: int = 50,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List user's conversations."""
    query = select(Conversation).where(Conversation.user_id == current_user.id)
    if search:
        query = query.where(Conversation.title.ilike(f"%{search}%"))
    query = query.order_by(Conversation.updated_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    conversations = list(result.scalars().all())

    # Add message count
    response = []
    for conv in conversations:
        count_result = await db.execute(
            select(func.count()).where(Message.conversation_id == conv.id)
        )
        count = count_result.scalar() or 0
        conv_data = ConversationResponse.model_validate(conv)
        conv_data.message_count = count
        response.append(conv_data)

    return response


@router.get("/conversations/{conversation_id}", response_model=ConversationDetail)
async def get_conversation(
    conversation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get conversation with messages."""
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
    )
    conversation = result.scalar_one_or_none()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")

    msg_result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at)
    )
    messages = list(msg_result.scalars().all())

    conv_detail = ConversationDetail.model_validate(conversation)
    conv_detail.messages = [MessageResponse.model_validate(m) for m in messages]
    return conv_detail


@router.put("/conversations/{conversation_id}", response_model=ConversationResponse)
async def update_conversation(
    conversation_id: uuid.UUID,
    data: ConversationUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update conversation (rename, change settings)."""
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
    )
    conversation = result.scalar_one_or_none()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(conversation, field, value)

    await db.flush()
    await db.refresh(conversation)
    return ConversationResponse.model_validate(conversation)


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_conversation(
    conversation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a conversation."""
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
    )
    conversation = result.scalar_one_or_none()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")

    await db.delete(conversation)
