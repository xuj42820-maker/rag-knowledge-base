"""API router registration."""

from fastapi import APIRouter

from app.api.endpoints import auth, chat, knowledge_base, models, prompts, users

api_router = APIRouter(prefix="/api")

api_router.include_router(auth.router)
api_router.include_router(chat.router)
api_router.include_router(knowledge_base.router)
api_router.include_router(models.router)
api_router.include_router(prompts.router)
api_router.include_router(users.router)