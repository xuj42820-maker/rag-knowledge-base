"""Chat service: LLM interaction with streaming support."""

import json
import logging
import uuid
from typing import AsyncGenerator, Optional

from openai import AsyncOpenAI
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.conversation import Conversation, Message
from app.models.model_config import ModelConfig
from app.embeddings.embeddings import EmbeddingService
from app.retriever.retriever import hybrid_retriever

logger = logging.getLogger(__name__)

DEFAULT_SYSTEM_PROMPT = (
    "You are a helpful AI assistant. Answer the user's questions based on the "
    "provided context when available. If the context doesn't contain relevant "
    "information, answer based on your general knowledge. Always respond in the "
    "same language as the user's question."
)


class ChatService:
    """Handle chat completions with RAG integration."""

    async def _get_model_config(
        self, db: AsyncSession, model_id: Optional[str] = None
    ) -> ModelConfig:
        """Get model configuration."""
        if model_id:
            result = await db.execute(
                select(ModelConfig).where(ModelConfig.id == uuid.UUID(model_id))
            )
            config = result.scalar_one_or_none()
            if config:
                return config

        # Fallback to default model
        result = await db.execute(
            select(ModelConfig).where(ModelConfig.is_default == True, ModelConfig.is_active == True)
        )
        config = result.scalar_one_or_none()
        if config:
            return config

        # Fallback to first active model
        result = await db.execute(
            select(ModelConfig).where(ModelConfig.is_active == True).limit(1)
        )
        config = result.scalar_one_or_none()
        if config:
            return config

        # Create a default config from settings
        return ModelConfig(
            name="Default",
            provider="openai",
            model_id=settings.DEFAULT_MODEL,
            api_key=settings.OPENAI_API_KEY,
            api_base=settings.OPENAI_API_BASE,
        )

    async def _build_messages(
        self,
        db: AsyncSession,
        conversation_id: uuid.UUID,
        user_message: str,
        system_prompt: Optional[str] = None,
        rag_context: Optional[str] = None,
    ) -> list[dict]:
        """Build the message list for the LLM."""
        # Get conversation history
        result = await db.execute(
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.created_at.desc())
            .limit(20)
        )
        history = list(reversed(result.scalars().all()))

        messages = []

        # System prompt
        sys_content = system_prompt or DEFAULT_SYSTEM_PROMPT
        if rag_context:
            sys_content += f"\n\n## Reference Context\n{rag_context}"
        messages.append({"role": "system", "content": sys_content})

        # History
        for msg in history:
            messages.append({"role": msg.role, "content": msg.content})

        # Current message
        messages.append({"role": "user", "content": user_message})
        return messages

    async def _get_rag_context(
        self,
        kb_id: str,
        query: str,
    ) -> Optional[str]:
        """Retrieve RAG context from knowledge base."""
        try:
            embedding_service = EmbeddingService()
            results = await hybrid_retriever.retrieve(
                kb_id=kb_id,
                query=query,
                embedding_service=embedding_service,
                top_k=settings.TOP_K,
                rerank_top_k=settings.RERANK_TOP_K,
                similarity_threshold=settings.SIMILARITY_THRESHOLD,
            )
            if not results:
                return None

            context_parts = []
            for i, r in enumerate(results, 1):
                source = r["metadata"].get("source", "unknown")
                context_parts.append(
                    f"[{i}] (source: {source}, score: {r['score']:.3f})\n{r['content']}"
                )
            return "\n\n".join(context_parts)
        except Exception as e:
            logger.error(f"RAG retrieval error: {e}")
            return None

    async def chat(
        self,
        db: AsyncSession,
        conversation_id: uuid.UUID,
        user_message: str,
        model_id: Optional[str] = None,
        kb_id: Optional[str] = None,
        system_prompt: Optional[str] = None,
    ) -> str:
        """Non-streaming chat completion."""
        model_config = await self._get_model_config(db, model_id)

        rag_context = None
        if kb_id:
            rag_context = await self._get_rag_context(kb_id, user_message)

        messages = await self._build_messages(
            db, conversation_id, user_message, system_prompt, rag_context
        )

        client = AsyncOpenAI(
            api_key=model_config.api_key,
            base_url=model_config.api_base,
        )

        response = await client.chat.completions.create(
            model=model_config.model_id,
            messages=messages,
            max_tokens=model_config.max_tokens,
            temperature=model_config.temperature,
            top_p=model_config.top_p,
        )

        return response.choices[0].message.content

    async def chat_stream(
        self,
        db: AsyncSession,
        conversation_id: uuid.UUID,
        user_message: str,
        model_id: Optional[str] = None,
        kb_id: Optional[str] = None,
        system_prompt: Optional[str] = None,
    ) -> AsyncGenerator[str, None]:
        """Streaming chat completion."""
        model_config = await self._get_model_config(db, model_id)

        rag_context = None
        if kb_id:
            rag_context = await self._get_rag_context(kb_id, user_message)

        messages = await self._build_messages(
            db, conversation_id, user_message, system_prompt, rag_context
        )

        client = AsyncOpenAI(
            api_key=model_config.api_key,
            base_url=model_config.api_base,
        )

        stream = await client.chat.completions.create(
            model=model_config.model_id,
            messages=messages,
            max_tokens=model_config.max_tokens,
            temperature=model_config.temperature,
            top_p=model_config.top_p,
            stream=True,
        )

        async for chunk in stream:
            if chunk.choices and chunk.choices[0].delta.content:
                yield chunk.choices[0].delta.content

    async def save_messages(
        self,
        db: AsyncSession,
        conversation_id: uuid.UUID,
        user_message: str,
        assistant_message: str,
        model: Optional[str] = None,
    ):
        """Save user and assistant messages to the database."""
        user_msg = Message(
            conversation_id=conversation_id,
            role="user",
            content=user_message,
        )
        assistant_msg = Message(
            conversation_id=conversation_id,
            role="assistant",
            content=assistant_message,
            model=model,
        )
        db.add(user_msg)
        db.add(assistant_msg)
        await db.flush()


chat_service = ChatService()
