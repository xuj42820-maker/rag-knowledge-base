"""Seed script: create default admin user and initial data."""

import asyncio

from app.core.config import settings
from app.core.security import hash_password
from app.database.connection import async_session, init_db, engine
from app.models.user import User
from app.models.model_config import ModelConfig, PromptTemplate

# Import all model modules so SQLAlchemy can resolve relationship names
# (e.g. User -> Conversation) when configuring mappers.
import app.models.conversation  # noqa: F401
import app.models.knowledge_base  # noqa: F401

from sqlalchemy import select


async def seed():
    """Seed the database with initial data."""
    await init_db()

    async with async_session() as db:
        # Create admin user if not exists
        result = await db.execute(select(User).where(User.username == "admin"))
        if not result.scalar_one_or_none():
            admin = User(
                email="admin@rag.local",
                username="admin",
                hashed_password=hash_password("admin123"),
                display_name="Administrator",
                role="admin",
            )
            db.add(admin)
            print("✓ Created admin user (admin / admin123)")

        # Create default model configs if none exist
        result = await db.execute(select(ModelConfig))
        if not result.scalars().first():
            models = [
                ModelConfig(
                    name="GPT-4o Mini",
                    provider="openai",
                    model_id="gpt-4o-mini",
                    api_key=settings.OPENAI_API_KEY or "sk-placeholder",
                    api_base="https://api.openai.com/v1",
                    is_default=True,
                    is_active=True,
                ),
                ModelConfig(
                    name="DeepSeek Chat",
                    provider="deepseek",
                    model_id="deepseek-chat",
                    api_key="sk-placeholder",
                    api_base="https://api.deepseek.com/v1",
                    is_default=False,
                    is_active=True,
                ),
                ModelConfig(
                    name="Qwen Turbo",
                    provider="qwen",
                    model_id="qwen-turbo",
                    api_key="sk-placeholder",
                    api_base="https://dashscope.aliyuncs.com/compatible-mode/v1",
                    is_default=False,
                    is_active=True,
                ),
            ]
            for m in models:
                db.add(m)
            print("✓ Created default model configurations")

        # Create default prompt templates
        result = await db.execute(select(PromptTemplate))
        if not result.scalars().first():
            prompts = [
                PromptTemplate(
                    name="Default Assistant",
                    description="General-purpose AI assistant",
                    content="You are a helpful AI assistant. Answer the user's questions accurately and concisely. Respond in the same language as the user's question.",
                    category="general",
                    is_system=True,
                    is_default=True,
                ),
                PromptTemplate(
                    name="RAG Assistant",
                    description="RAG-powered assistant with context",
                    content="You are a helpful AI assistant. Answer the user's questions based on the provided context. If the context doesn't contain relevant information, say so and answer based on your general knowledge. Always cite sources when using context. Respond in the same language as the user's question.\n\nContext:\n{{context}}",
                    variables=["context"],
                    category="rag",
                    is_system=True,
                    is_default=False,
                ),
                PromptTemplate(
                    name="Code Assistant",
                    description="Programming and code helper",
                    content="You are an expert software engineer. Help the user with coding questions, debugging, and code review. Provide clear explanations and well-formatted code examples. Use the same programming language as the user unless asked otherwise.",
                    category="code",
                    is_system=True,
                    is_default=False,
                ),
                PromptTemplate(
                    name="Translator",
                    description="Language translation assistant",
                    content="You are a professional translator. Translate the user's text to the requested language. Maintain the original tone, style, and meaning. If no target language is specified, translate to Chinese.",
                    category="translation",
                    is_system=True,
                    is_default=False,
                ),
            ]
            for p in prompts:
                db.add(p)
            print("✓ Created default prompt templates")

        await db.commit()
    print("\n✓ Database seeding complete!")


if __name__ == "__main__":
    asyncio.run(seed())
