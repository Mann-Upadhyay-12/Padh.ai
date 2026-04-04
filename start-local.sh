#!/bin/bash

echo "🧹 Cleaning up stale processes..."
# Kill everything using project ports
for port in 3000 5000 8000 8004 8005 8006 8007 8008 8009 8010 8011 8012 8013; do
    fuser -k ${port}/tcp 2>/dev/null || true
done

# Kill by name as a fallback
pkill -9 -f uvicorn 2>/dev/null || true
pkill -9 -f nodemon 2>/dev/null || true
pkill -9 -f vite 2>/dev/null || true
pkill -9 -f "./main" 2>/dev/null || true
pkill -9 -f "celery" 2>/dev/null || true

# Activate virtual environment
if [ -d ".venv" ]; then
    echo "🐍 Activating virtual environment..."
    source .venv/bin/activate
else
    echo "❌ Virtual environment not found. Please run ./setup-local.sh first."
    exit 1
fi

echo "🚀 Starting Infrastructure (Docker)..."
docker compose -f docker-compose-infra.yml up -d

echo "⏳ Waiting for databases to be ready..."
until docker exec padhai_postgres pg_isready -U postgres > /dev/null 2>&1; do
  sleep 1
done

# Standard Database URLs (Prisma compatible)
export DATABASE_URL="postgresql://postgres:root@localhost:5432/padhai_app_db"
export DATABASE_URL_SYNC="postgresql://postgres:root@localhost:5432/padhai_app_db" # Fallback

# Specific database URLs for services that use their own DBs
export ANALYTICS_DATABASE_URL="postgresql://postgres:root@localhost:5432/padhai_analytics_db"
export EVENTS_DATABASE_URL="postgresql://postgres:root@localhost:5432/padhai_events_db"

export REDIS_URL="redis://localhost:6379/0"
export RABBITMQ_URL="amqp://guest:guest@localhost:5672/"

# Service URLs for API Gateway
export AUTH_SERVICE_URL="http://localhost:8004"
export NOTIFICATION_SERVICE_URL="http://localhost:8005"
export ANALYTICS_SERVICE_URL="http://localhost:8006"
export DOCUMENT_PROCESSING_SERVICE_URL="http://localhost:8007"
export EVENT_BUS_SERVICE_URL="http://localhost:8008"
export MAIL_SERVICE_URL="http://localhost:8009"
export PDF_HOSTING_SERVICE_URL="http://localhost:8010"
export QUESTION_SERVICE_URL="http://localhost:8011"
export READING_PROGRESS_SERVICE_URL="http://localhost:8012"
export SESSION_SERVICE_URL="http://localhost:8013"
export BACKEND_SERVICE_URL="http://localhost:8000"

# AI Configuration (Ollama)
export OLLAMA_BASE_URL="http://localhost:11434"
export OLLAMA_MODEL="dolphin-llama3:latest"

# Generate Prisma clients (Python version)
echo "💎 Generating Prisma clients..."
for dir in services/*-service/; do
    if [ -f "$dir/prisma/schema.prisma" ]; then
        echo "Prisma generate in $dir"
        (cd "$dir" && python -m prisma generate)
    fi
done

echo "🌟 Launching Padh.ai locally..."

# Python Services
echo "🔹 Starting Auth Service (8004)..."
(cd services/auth-service && uvicorn app.main:app --port 8004 --host 0.0.0.0) &

echo "🔹 Starting Analytics Service (8006)..."
# Overriding the DB URL for analytics specifically
export DATABASE_URL=$ANALYTICS_DATABASE_URL
export DATABASE_URL_SYNC=$ANALYTICS_DATABASE_URL
(cd services/analytics-service && uvicorn app.main:app --port 8006 --host 0.0.0.0) &

# Reset for other services
export DATABASE_URL="postgresql://postgres:root@localhost:5432/padhai_app_db"

echo "🔹 Starting Document Service (8007)..."
(cd services/document-processing-service && uvicorn app.main:app --port 8007 --host 0.0.0.0) &

echo "🔹 Starting Document Worker (Celery)..."
(cd services/document-processing-service && celery -A celery_app worker --loglevel=info) &

echo "🔹 Starting Event Bus (8008)..."
export DATABASE_URL=$EVENTS_DATABASE_URL
(cd services/event-bus-service && uvicorn app.main:app --port 8008 --host 0.0.0.0) &

# Reset for other services
export DATABASE_URL="postgresql://postgres:root@localhost:5432/padhai_app_db"

echo "🔹 Starting Question Service (8011)..."
(cd services/question-service && uvicorn app.main:app --port 8011 --host 0.0.0.0) &

echo "🔹 Starting Session Service (8013)..."
(cd services/session-service && uvicorn app.main:app --port 8013 --host 0.0.0.0) &

echo "🔹 Starting Reading Progress (8012)..."
(cd services/reading-progress-service && uvicorn app.main:app --port 8012 --host 0.0.0.0) &

echo "🔹 Starting Mail Service (8009)..."
(cd services/mail-service && uvicorn app.main:app --port 8009 --host 0.0.0.0) &

echo "🔹 Starting Main AI Backend (8000)..."
(cd backend && uvicorn app.main:app --port 8000 --host 0.0.0.0) &

# Go Services (Assuming they were built by setup-local.sh)
echo "🔹 Starting Notification Service (8005)..."
(cd services/notification-service && PORT=8005 ./main) &

echo "🔹 Starting PDF Hosting Service (8010)..."
(cd services/pdf-hosting-service && PORT=8010 ./main) &

# API Gateway & Frontend
echo "🔹 Starting API Gateway (5000)..."
(cd api-gateway && npm run dev) &

echo "🔹 Starting Frontend (3000)..."
(cd frontend && npm run dev -- --host 0.0.0.0) &

echo "------------------------------------------------"
echo "✅ All services started!"
echo "🌐 Frontend: http://localhost:3000"
echo "🔌 API Gateway: http://localhost:5000"
echo "📊 To view logs, keep this terminal open (Ctrl+C to stop all)"
echo "------------------------------------------------"
