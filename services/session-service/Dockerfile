FROM python:3.11

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    curl \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY requirements.txt .
RUN pip install --no-cache-dir --default-timeout=100 -r requirements.txt

# Copy application
COPY app/ ./app/
COPY prisma/ ./prisma/

# Expose port
EXPOSE 8013

# Run application
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8013"]
