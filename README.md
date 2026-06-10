# Padh.ai

Padh.ai is an advanced, AI-driven educational platform designed to enhance student learning through intelligent document processing, personalized study aids, and real-time behavioral insights.

## Core Features

- **Intelligent Document Processing:** Async PDF and video processing with automated section extraction and metadata generation.
- **AI-Powered Study Aids:** Automated note generation, quiz creation, and context-aware tutor chat based on uploaded content.
- **Behavioral Insights:** Real-time tracking of reading progress and attention-aware interventions.
- **Teacher Dashboard:** Comprehensive analytics and mastery heatmaps for educators to monitor student performance.

## Architecture

The project follows a microservices architecture for scalability and maintainability:

- **API Gateway (Node.js/Express):** Central entry point for all client requests, handling authentication and routing.
- **AI Service (Python/FastAPI):** Orchestrates Large Language Model (LLM) interactions and RAG (Retrieval-Augmented Generation).
- **Document Processing (Python/Celery):** Handles heavy lifting for document parsing and indexing asynchronously.
- **Data Persistence:** PostgreSQL for relational data and pgvector for high-performance semantic search.

## Getting Started

### Prerequisites

- Docker and Docker Compose
- Node.js (v18+)
- Python (v3.10+)

### Local Development

1. Clone the repository.
2. Run the setup script:
   ```bash
   ./start-local.sh
   ```
3. Access the frontend at `http://localhost:3000` and the API gateway at `http://localhost:5000`.

## Tech Stack

- **Frontend:** React, TypeScript, Tailwind CSS, Vite.
- **Backend:** Node.js, Python (FastAPI, Flask).
- **Database:** PostgreSQL, Redis.
- **Infrastructure:** Docker, RabbitMQ, Celery.

## License

MIT
