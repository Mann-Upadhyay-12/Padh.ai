#!/bin/bash

echo "🚀 Starting Padhai Learning Platform..."

# Start all services using the specific docker-compose file
docker-compose -f "$(dirname "$0")/../document-processing-service/docker-compose.yml" up -d

# Wait for services to be healthy
echo "⏳ Waiting for services to be healthy..."
sleep 10

# Check service health
echo "🔍 Checking service health..."
curl -s http://localhost:8001/health | jq .
curl -s http://localhost:8002/health | jq .
curl -s http://localhost:8003/health | jq .
curl -s http://localhost:8004/health | jq .
curl -s http://localhost:8005/health | jq .
curl -s http://localhost:8006/health | jq .

echo "✅ All services started!"
echo ""
echo "📊 Service URLs:"
echo "  Analytics Service:          http://localhost:8001"
echo "  Session Service:            http://localhost:8002"
echo "  Reading Progress Service:   http://localhost:8003"
echo "  Question Service:           http://localhost:8004"
echo "  Document Service:           http://localhost:8005"
echo "  Event Bus Service:          http://localhost:8006"
echo ""
echo "🔧 Management UIs:"
echo "  RabbitMQ:                   http://localhost:15672 (guest/guest)"
echo ""
echo "📚 API Documentation:"
echo "  Document Service Docs:      http://localhost:8005/docs"
