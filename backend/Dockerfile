FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Install build dependencies just in case, though 3.11 pre-built wheels exist
RUN apt-get update && apt-get install -y gcc curl && rm -rf /var/lib/apt/lists/*

# Copy local requirements
COPY requirements.txt .

# Install dependencies rapidly using pre-built wheels for Python 3.11
RUN pip install --no-cache-dir -r requirements.txt

# Copy source
COPY . .

# Start uvicorn
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
