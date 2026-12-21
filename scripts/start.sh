#!/bin/bash

echo "========================================"
echo "  RAG Knowledge Base - Startup Script"
echo "========================================"
echo ""

# Check .env
if [ ! -f .env ]; then
    echo "Creating .env from .env.example..."
    cp .env.example .env
    echo "⚠  Please edit .env with your API key before continuing."
    echo ""
fi

echo "Starting services with Docker Compose..."
docker compose up -d --build

echo ""
echo "========================================"
echo "  Services starting..."
echo "========================================"
echo ""
echo "  Frontend:    http://localhost:3000"
echo "  Backend API: http://localhost:8001"
echo "  Swagger:     http://localhost:8001/docs"
echo "  ChromaDB:    http://localhost:8000"
echo ""
echo "  Default admin: admin / admin123"
echo ""
echo "  Run 'docker compose logs -f' to see logs"
echo "========================================"
