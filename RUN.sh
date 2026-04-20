#!/bin/bash

# UnPadh.ai MASTER Startup Script (v2.0)
# This script orchestrates Infra (Docker), AI Backend (Docker), Microservices (Native), and Frontend.

GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BLUE}=====================================${NC}"
echo -e "${BLUE}      UnPadh.ai Master Orchestrator   ${NC}"
echo -e "${BLUE}=====================================${NC}"

# 1. Cleanup
echo -e "${BLUE}🧹 Cleaning up stale processes...${NC}"
mkdir -p logs

# Only kill processes LISTENING on project ports
# This is safe and won't kill browsers or other clients connected to the services.
PORTS=(3000 3001 5000 8000 8004 8005 8006 8007 8008 8009 8010 8011 8012 8013)
for port in "${PORTS[@]}"; do
    pid=$(lsof -ti tcp:$port -sTCP:LISTEN 2>/dev/null)
    if [ -n "$pid" ]; then
        echo -e "  - Releasing port $port (PID: $pid)"
        kill -15 "$pid" 2>/dev/null || kill -9 "$pid" 2>/dev/null
    fi
done

# Surgical cleanup for background processes belonging to this project
PROJECT_ROOT=$(pwd)
# We check if the process is running from our project directory
for pid in $(pgrep -f "uvicorn|api-gateway|nodemon|vite|celery"); do
    if [ -d "/proc/$pid" ]; then
        cwd=$(readlink "/proc/$pid/cwd" 2>/dev/null)
        if [[ "$cwd" == "$PROJECT_ROOT"* ]]; then
            echo -e "  - Stopping project process $pid..."
            kill -15 "$pid" 2>/dev/null || kill -9 "$pid" 2>/dev/null
        fi
    fi
done

# 2. Infra & AI Backend (Docker)
echo -e "${BLUE}🚀 Starting Infrastructure & AI Backend...${NC}"
docker compose -f docker-compose-infra.yml up -d
docker compose up -d

# 3. Environment Setup (From start-local.sh)
if [ -d ".venv" ]; then
    source .venv/bin/activate
else
    echo -e "${RED}❌ .venv not found. Run ./setup-local.sh first!${NC}"
    exit 1
fi

export DATABASE_URL="postgresql://postgres:root@127.0.0.1:5432/padhai_app_db"
export REDIS_URL="redis://127.0.0.1:6379/0"
export RABBITMQ_URL="amqp://guest:guest@127.0.0.1:5672/"

# Service URLs
export AUTH_SERVICE_URL="http://127.0.0.1:8004"
export ANALYTICS_SERVICE_URL="http://127.0.0.1:8006"
export DOCUMENT_PROCESSING_SERVICE_URL="http://127.0.0.1:8007"
export SESSION_SERVICE_URL="http://127.0.0.1:8013"
export BACKEND_SERVICE_URL="http://127.0.0.1:8000"

# 4. Starting Microservices (Native Background)
echo -e "${BLUE}🔹 Starting Microservices...${NC}"
(cd services/auth-service && uvicorn app.main:app --port 8004 --host 127.0.0.1) > logs/auth.log 2>&1 &
(cd services/analytics-service && uvicorn app.main:app --port 8006 --host 127.0.0.1) > logs/analytics.log 2>&1 &
(cd services/document-processing-service && uvicorn app.main:app --port 8007 --host 127.0.0.1) > logs/doc.log 2>&1 &
(cd services/session-service && uvicorn app.main:app --port 8013 --host 127.0.0.1) > logs/session.log 2>&1 &
(cd services/reading-progress-service && uvicorn app.main:app --port 8012 --host 127.0.0.1) > logs/progress.log 2>&1 &

# 5. Starting API Gateway (Port 5000)
echo -e "${BLUE}🔹 Starting API Gateway (5000)...${NC}"
(cd api-gateway && npm run dev) > logs/gateway.log 2>&1 &

# 6. Starting Frontend (Port 3001)
echo -e "${BLUE}🔹 Starting Frontend (3001)...${NC}"
echo -e "${GREEN}=====================================${NC}"
echo -e "${GREEN}All services are initializing!${NC}"
echo -e "${BLUE}Frontend: http://127.0.0.1:3001${NC}"
echo -e "${BLUE}AI Backend: http://127.0.0.1:8000${NC}"
echo -e "${BLUE}Gateway: http://127.0.0.1:5000${NC}"
echo -e "${GREEN}=====================================${NC}"

cd frontend
npm run dev
