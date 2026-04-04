#!/bin/bash

# Start Infrastructure
service postgresql start
service redis-server start
service rabbitmq-server start

# Shared Environment Variables
export DB_HOST=localhost
export DB_PORT=5432
export DB_USER=postgres
export DB_PASSWORD=root
export DB_NAME=padhai_app_db

export REDIS_HOST=localhost
export REDIS_PORT=6379
export RABBITMQ_URL="amqp://guest:guest@localhost:5672/"

export SECRET_KEY="your_super_secret_jwt_key_change_in_production"
export ALGORITHM="HS256"

# Run Prisma Generation for all services
echo "📦 Generating Prisma clients..."
cd /app/services/auth-service && npx prisma generate --schema prisma/schema.prisma
cd /app/services/document-processing-service && npx prisma generate --schema prisma/schema.prisma
cd /app/services/question-service && npx prisma generate --schema prisma/schema.prisma
cd /app/services/reading-progress-service && npx prisma generate --schema prisma/schema.prisma
cd /app/services/session-service && npx prisma generate --schema prisma/schema.prisma

# AI Configuration (Ollama / Local LLM)
export OLLAMA_BASE_URL="http://localhost:11434"
export OLLAMA_MODEL="dolphin-llama3:latest"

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

# Start Supervisor
exec supervisord -c /app/supervisord.conf
