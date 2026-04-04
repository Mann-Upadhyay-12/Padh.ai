FROM debian:bookworm-slim

# Prevent interactive prompts
ENV DEBIAN_FRONTEND=noninteractive

# Install Runtimes and Infrastructure
RUN apt-get update && apt-get install -y \
    curl gnupg procps supervisor \
    postgresql postgresql-contrib \
    redis-server \
    rabbitmq-server \
    python3 python3-pip python3-venv \
    && rm -rf /var/lib/apt/lists/*

# Install Node.js 22
RUN curl -fsSLk https://deb.nodesource.com/setup_22.x | bash - && \
    apt-get install -y nodejs && \
    rm -rf /var/lib/apt/lists/*

# Install Go 1.22.4
RUN curl -fsSLk https://go.dev/dl/go1.22.4.linux-amd64.tar.gz | tar -C /usr/local -xzf -
ENV PATH=$PATH:/usr/local/go/bin

# Set up Workspace
WORKDIR /app
COPY . .

# Install Dependencies for all services
RUN echo "📦 Installing all dependencies... this may take a while." && \
    # API Gateway
    (cd api-gateway && npm install) && \
    # Frontend
    (cd frontend && npm install) && \
    # Go Services
    for dir in services/*-service/; do \
        if [ -f "$dir/go.mod" ]; then \
            echo "Building Go service $dir" && \
            (cd "$dir" && go mod tidy && go build -o main ./cmd/main.go); \
        fi \
    done && \
    # Python Services
    pip install --break-system-packages -r backend/requirements.txt && \
    for dir in services/*-service/; do \
        if [ -f "$dir/requirements.txt" ]; then \
            echo "Installing Python deps for $dir" && \
            pip install --break-system-packages -r "$dir/requirements.txt"; \
        fi \
    done

# Configure Postgres
USER postgres
RUN /etc/init.d/postgresql start && \
    psql --command "ALTER USER postgres WITH PASSWORD 'root';" && \
    psql --command "CREATE DATABASE padhai_app_db;" && \
    psql --command "CREATE DATABASE padhai_analytics_db;" && \
    psql --command "CREATE DATABASE padhai_events_db;" && \
    # Apply schemas
    psql -d padhai_app_db -f database/postgre/schemas/schema.sql && \
    psql -d padhai_analytics_db -f database/postgre/init/analyticsdb.sql && \
    psql -d padhai_events_db -f database/postgre/init/eventdb.sql && \
    psql -d padhai_app_db -f database/postgre/seeds/01_users.sql

USER root

# Expose ports
EXPOSE 3000 5000

# Entrypoint script to start everything
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
CMD ["/entrypoint.sh"]
