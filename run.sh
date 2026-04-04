#!/bin/bash

IMAGE_NAME="padhai-all-in-one"
CONTAINER_NAME="padhai_platform"

echo "🌟 Padh.ai All-in-One Docker Orchestrator"
echo "------------------------------------------------"

# Check if docker is installed
if ! [ -x "$(command -v docker)" ]; then
  echo "❌ Error: docker is not installed." >&2
  exit 1
fi

# Build image if it doesn't exist or if --build flag is provided
if [[ "$(docker images -q $IMAGE_NAME 2> /dev/null)" == "" ]] || [[ "$1" == "--build" ]]; then
  echo "🏗️ Building All-in-One Docker image (this will take a while)..."
  docker build -t $IMAGE_NAME .
fi

# Stop and remove existing container if running
if [ "$(docker ps -aq -f name=$CONTAINER_NAME)" ]; then
    echo "🛑 Stopping existing container..."
    docker stop $CONTAINER_NAME > /dev/null
    docker rm $CONTAINER_NAME > /dev/null
fi

echo "🚀 Launching Padh.ai Platform in ONE container..."
docker run -d \
  --name $CONTAINER_NAME \
  --add-host=host.docker.internal:host-gateway \
  -p 3000:3000 \
  -p 5000:5000 \
  -p 8004-8013:8004-8013 \
  $IMAGE_NAME

echo "------------------------------------------------"
echo "✅ Platform is starting!"
echo "🌐 Frontend: http://localhost:3000"
echo "🔌 API Gateway: http://localhost:5000"
echo ""
echo "📊 To view logs from all services:"
echo "   docker logs -f $CONTAINER_NAME"
echo ""
echo "🛑 To stop the platform:"
echo "   docker stop $CONTAINER_NAME"
echo "------------------------------------------------"
