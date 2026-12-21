# RAG Knowledge Base Chat System

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![ChromaDB](https://img.shields.io/badge/ChromaDB-Vector%20Store-7C3AED?style=flat-square)
![Docker](https://img.shields.io/badge/Docker%20Compose-Deployment-2496ED?style=flat-square&logo=docker&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green?style=flat-square)

Enterprise-grade AI chat system with Retrieval-Augmented Generation (RAG).

> **中文简介**：企业级 RAG 知识库问答系统——上传文档（PDF/DOCX/Excel 等）自动分块、向量化入库，问答时混合检索 + 重排召回相关片段注入 Prompt，流式输出带引用来源的回答。支持多知识库、多模型（OpenAI/DeepSeek/Qwen 等）、JWT 权限与全套 Web 管理界面，Docker Compose 一键部署。

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (Next.js 15)                    │
│  React 19 · TypeScript · TailwindCSS · Shadcn UI · Zustand  │
├─────────────────────────────────────────────────────────────┤
│                      REST API / SSE                          │
├─────────────────────────────────────────────────────────────┤
│                   Backend (FastAPI)                           │
│  Python 3.12 · LangChain · OpenAI Compatible API             │
├─────────────┬───────────────┬───────────────────────────────┤
│ PostgreSQL  │    Redis      │  ChromaDB (Vector Store)       │
│ (Metadata)  │   (Cache)     │  (Embeddings + Search)         │
└─────────────┴───────────────┴───────────────────────────────┘
```

## Features

### AI Chat
- Streaming output (SSE)
- Markdown rendering with syntax highlighting
- LaTeX formula support (KaTeX)
- Multi-turn conversation memory
- ChatGPT-like interface

### RAG Knowledge Base
- File upload: PDF, DOCX, TXT, MD, Excel, CSV
- Automatic text chunking
- Embedding generation (OpenAI compatible)
- Vector storage in ChromaDB
- Hybrid retrieval with reranking
- Per-Knowledge-Base vector collections

### Knowledge Base Management
- Create / delete knowledge bases
- Upload / delete documents
- Document processing status tracking
- Chunk and vector count statistics

### User System
- Registration and login
- JWT authentication
- Admin and User roles
- User management (admin)

### Chat History
- Create / delete conversations
- Search conversations
- Rename conversations
- Auto-save messages

### Prompt Management
- System prompt templates
- Template variables (`{{variable}}`)
- Category organization

### Model Management
- Multi-provider support: OpenAI, DeepSeek, Qwen, Claude, Gemini
- Unified OpenAI-compatible API interface
- Per-model configuration (temperature, max_tokens, etc.)
- Default model selection

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15, React 19, TypeScript, TailwindCSS, Shadcn UI, Framer Motion, Zustand |
| Backend | FastAPI, Python 3.12, LangChain, SQLAlchemy (async) |
| Database | PostgreSQL 16, Redis 7 |
| Vector DB | ChromaDB |
| Auth | JWT (python-jose + passlib) |
| LLM | OpenAI Compatible API |
| Deployment | Docker, Docker Compose |

## Quick Start

### Prerequisites
- Docker & Docker Compose
- An OpenAI-compatible API key

### 1. Clone and configure

```bash
cp .env.example .env
# Edit .env with your API key and settings
```

### 2. Start with Docker Compose

```bash
docker compose up -d --build
```

### 3. Access

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8001 |
| Swagger Docs | http://localhost:8001/docs |
| ChromaDB | http://localhost:8000 |

### 4. Register

Open http://localhost:3000 and register a new account.
The first registered user automatically gets admin role.

## Development (without Docker)

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt

# Start PostgreSQL, Redis, ChromaDB separately
# Then run:
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## API Endpoints

### Authentication
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |

### Chat
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/chat/completions` | Chat completion (stream/non-stream) |
| GET | `/api/chat/conversations` | List conversations |
| GET | `/api/chat/conversations/{id}` | Get conversation with messages |
| PUT | `/api/chat/conversations/{id}` | Update conversation |
| DELETE | `/api/chat/conversations/{id}` | Delete conversation |

### Knowledge Base
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/knowledge-bases` | List knowledge bases |
| POST | `/api/knowledge-bases` | Create knowledge base |
| GET | `/api/knowledge-bases/{id}` | Get KB with documents |
| PUT | `/api/knowledge-bases/{id}` | Update knowledge base |
| DELETE | `/api/knowledge-bases/{id}` | Delete knowledge base |
| POST | `/api/knowledge-bases/{id}/documents` | Upload document |
| DELETE | `/api/knowledge-bases/{id}/documents/{doc_id}` | Delete document |

### Models
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/models` | List models |
| POST | `/api/models` | Create model (admin) |
| PUT | `/api/models/{id}` | Update model (admin) |
| DELETE | `/api/models/{id}` | Delete model (admin) |

### Prompts
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/prompts` | List prompts |
| POST | `/api/prompts` | Create prompt |
| PUT | `/api/prompts/{id}` | Update prompt |
| DELETE | `/api/prompts/{id}` | Delete prompt |

### Users (Admin)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/users` | List users |
| PUT | `/api/users/{id}/role` | Update user role |
| PUT | `/api/users/{id}/toggle-active` | Toggle user status |
| DELETE | `/api/users/{id}` | Delete user |

## Database Schema

```
users
├── id (UUID PK)
├── email, username, hashed_password
├── display_name, avatar_url
├── role (admin/user), is_active
└── created_at, updated_at

conversations
├── id (UUID PK)
├── user_id (FK → users)
├── title, model_id, system_prompt
├── kb_id (FK → knowledge_bases)
└── created_at, updated_at

messages
├── id (UUID PK)
├── conversation_id (FK → conversations)
├── role (user/assistant/system)
├── content, model, token_count
└── created_at

knowledge_bases
├── id (UUID PK)
├── owner_id (FK → users)
├── name, description
├── embedding_model, chunk_size, chunk_overlap
├── doc_count, chunk_count, vector_count
└── created_at, updated_at

documents
├── id (UUID PK)
├── kb_id (FK → knowledge_bases)
├── filename, file_path, file_type, file_size
├── chunk_count, vector_count
├── status (pending/processing/completed/error)
└── created_at, updated_at

model_configs
├── id (UUID PK)
├── name, provider, model_id
├── api_key, api_base
├── max_tokens, temperature, top_p
└── is_default, is_active

prompt_templates
├── id (UUID PK)
├── name, description, content
├── variables (JSON), category
└── is_system, is_default
```

## RAG Pipeline

```
User Question
    ↓
Embedding Service (OpenAI Compatible)
    ↓
ChromaDB Vector Search (top_k=10)
    ↓
Similarity Threshold Filter (≥0.3)
    ↓
Reranker (Cross-Encoder / Keyword Fallback)
    ↓
Top-K Results (rerank_top_k=5)
    ↓
Context Injection into System Prompt
    ↓
LLM Chat Completion
    ↓
Streaming Response
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OPENAI_API_KEY` | - | OpenAI-compatible API key |
| `OPENAI_API_BASE` | `https://api.openai.com/v1` | API base URL |
| `DEFAULT_MODEL` | `gpt-4o-mini` | Default chat model |
| `DEFAULT_EMBEDDING_MODEL` | `text-embedding-3-small` | Default embedding model |
| `DATABASE_URL` | `postgresql+asyncpg://...` | PostgreSQL connection |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis connection |
| `CHROMA_HOST` | `localhost` | ChromaDB host |
| `CHROMA_PORT` | `8000` | ChromaDB port |
| `SECRET_KEY` | - | App secret key |
| `JWT_SECRET_KEY` | - | JWT signing key |

## License

MIT
