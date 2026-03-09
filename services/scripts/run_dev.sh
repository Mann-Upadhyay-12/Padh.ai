#!/bin/bash

# Run individual service for development
SERVICE=${1:-document}

case $SERVICE in
  "document")
    echo "🚀 Starting Document Service..."
    cd document-processing-service
    python -m app.main
    ;;
  
  "worker")
    echo "🚀 Starting Document Worker..."
    cd document-processing-service
    celery -A celery_app worker --loglevel=info
    ;;
  
  "session")
    echo "🚀 Starting Session Service..."
    cd session-service
    python -m app.main
    ;;
  
  "progress")
    echo "🚀 Starting Reading Progress Service..."
    cd reading-progress-service
    python -m app.main
    ;;
  
  "question")
    echo "🚀 Starting Question Service..."
    cd question-service
    python -m app.main
    ;;
  
  "event-bus")
    echo "🚀 Starting Event Bus Service..."
    cd event-bus-service
    python -m app.main
    ;;
  
  "analytics")
    echo "🚀 Starting Analytics Service..."
    cd analytics-service
    python -m app.main
    ;;
  
  *)
    echo "❌ Unknown service: $SERVICE"
    echo "Usage: ./run_dev.sh [document|worker|session|progress|question|event-bus|analytics]"
    exit 1
    ;;
esac
