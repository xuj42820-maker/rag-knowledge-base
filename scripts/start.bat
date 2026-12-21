@echo off
echo ========================================
echo   RAG Knowledge Base - Startup Script
echo ========================================
echo.

if not exist .env (
    echo Creating .env from .env.example...
    copy .env.example .env
    echo.
    echo WARNING: Please edit .env with your API key before continuing.
    echo.
)

echo Starting services with Docker Compose...
docker compose up -d --build

echo.
echo ========================================
echo   Services starting...
echo ========================================
echo.
echo   Frontend:    http://localhost:3000
echo   Backend API: http://localhost:8001
echo   Swagger:     http://localhost:8001/docs
echo   ChromaDB:    http://localhost:8000
echo.
echo   Default admin: admin / admin123
echo.
echo   Run 'docker compose logs -f' to see logs
echo ========================================
pause
