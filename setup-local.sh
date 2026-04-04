#!/bin/bash

echo "📦 Setting up local development environment (Ollama focus)..."

# Python Virtual Environment
echo "🐍 Creating Python virtual environment (.venv) using python3.12..."
python3.12 -m venv --system-site-packages .venv
source .venv/bin/activate

echo "🔹 Installing Python dependencies..."
# Upgrade core tools
pip install --upgrade pip setuptools wheel --default-timeout=100 --retries=10

# Install the rest
pip install --default-timeout=100 --retries=10 -r backend/requirements.txt
pip install --default-timeout=100 --retries=10 prisma uvicorn celery redis

for dir in services/*-service/; do
    if [ -f "$dir/requirements.txt" ]; then
        echo "Installing deps for $dir"
        pip install --default-timeout=100 --retries=10 -r "$dir/requirements.txt"
    fi
done

# API Gateway
echo "🔹 Installing API Gateway dependencies..."
(cd api-gateway && npm install)

# Frontend
echo "🔹 Installing Frontend dependencies..."
(cd frontend && npm install)

# Go Services
echo "🔹 Building Go services..."
for dir in services/*-service/; do
    if [ -f "$dir/go.mod" ]; then
        echo "Building Go service $dir"
        (cd "$dir" && go mod tidy && go build -o main ./cmd/main.go)
    fi
done

echo "✅ Setup complete! Use ./start-local.sh to launch the project."
