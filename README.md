# UnPadh.ai (Padh.ai MVP)


UnPadh.ai is a comprehensive, microservices-based AI learning platform designed for the B2B2C college market. It empowers teachers to manage educational content and sessions while providing students with an AI-driven, personalized study experience.

> [!WARNING]
> This project is currently an MVP and a representation of the full Padh.ai vision. Some features are in active development.
> MOSTLY VIBECODED SO DONT KILL ME PLS

## Core Mission

The platform aims to bridge the gap between passive content consumption and active learning by using AI to generate personalized study materials, track reading attention, and provide contextual assistance, all while fostering a competitive and collaborative learning environment.

## Key Features

### For Teachers & Faculty
- **Session Management**: Create and manage batch/cohort-based study sessions.
- **Content Orchestration**: Upload and organize documents (PDFs) and video lectures.
- **AI-Powered Assessments**: Create objective and subjective quizzes with AI-defined marking schemes.
- **Insight Dashboards**: Track student progress and engagement across materials.

### For Students
- **Focus Mode**: Dedicated interfaces for PDF reading and video watching with integrated tools.
- **Personalized Notes**: AI-generated study notes tailored to individual preferences (detail level, tone, diagrams).
- **Adaptive Learning**: Reading attention tracking (scroll-speed aware) and "What Next?" recommendations.
- **Interactive Tools**: Context-aware tutor chat, flashcards, and mind maps.
- **Gamification**: Earn coins through study milestones and participate in competitive learning contests.

## System Architecture

UnPadh.ai utilizes a robust microservices architecture to ensure scalability and modularity.

### Component Overview
- **Frontend**: React (Vite) + TypeScript + Shadcn UI.
- **API Gateway**: Express.js (handles routing, authentication, and large file uploads).
- **AI Backend**: Python (FastAPI) for core LLM orchestration and RAG.
- **Microservices**:
  - `auth-service`: JWT-based identity and access management.
  - `document-processing-service`: Asynchronous PDF parsing and section extraction (Python/Celery).
  - `pdf-hosting-service`: High-performance PDF delivery (Go).
  - `notification-service`: Real-time WebSocket alerts (Go).
  - `reading-progress-service`: Tracking student engagement and scroll behavior.
  - `question-service`: AI-driven quiz and question generation.
  - `analytics-service`: Data aggregation and reporting.
  - `session-service`: Management of course cohorts and study sessions.
  - `mail-service`: Transactional email delivery.
- **Data & Messaging**:
  - **Database**: PostgreSQL (multi-DB setup managed via Prisma).
  - **Cache**: Redis (session storage and temporary data).
  - **Message Broker**: RabbitMQ (event-driven communication between services).

## Tech Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, Lucide Icons |
| **Gateway** | Node.js, Express, Multer, Axios |
| **Python Services** | FastAPI, Celery, Prisma Python, Uvicorn |
| **Go Services** | Go, Gin/Echo (standard library), WebSockets |
| **Infrastructure** | Docker, PostgreSQL, Redis, RabbitMQ, Ollama (Local AI) |

## Getting Started

### Prerequisites
- Docker and Docker Compose
- Node.js (v18+)
- Python 3.12+
- Go 1.21+
- PostgreSQL, Redis, and RabbitMQ (can be run via included infra compose)

### Local Setup
1. **Clone the repository**
2. **Configure Environment**: Copy `.env.example` files in relevant service directories and the root.
3. **Run Setup Script**:
   ```bash
   ./setup-local.sh
   ```
   This will install dependencies for all services, the gateway, and the frontend, and build the Go services.

4. **Launch the Platform**:
   ```bash
   ./RUN.sh
   ```
   This master script orchestrates the infrastructure (Docker), microservices (Native), and the frontend.

### Service Endpoints (Default)
- **Frontend**: `http://localhost:3000` (or `3001` depending on startup)
- **API Gateway**: `http://localhost:5000`
- **AI Backend**: `http://localhost:8000`

## Development Roadmap

### Completed
- Full PostgreSQL schema design and deployment.
- Microservices scaffolding and inter-service communication.
- API Gateway with hardened upload support and media proxying.
- Focus Mode UI with PDF and Video viewers.
- Teacher/Faculty role-based dashboards (Mastery Heatmaps, Engagement Alerts, Grading).
- Local orchestration logic for multi-service development.

### In Progress
- Implementation of the AI "Brain" (Indexing, Note Engine, RAG).
- Reading progress tracking and attention monitoring.
- Real-time notification system via WebSockets.

## AI Implementation Details
The platform uses a specialized `AI_COMMUNICATION_SPEC.md` to define interactions between the backend and LLM providers. It supports:
- **Markdown Note Generation**: Uses a `[detail][tone][flags]` grammar for personalized outputs.
- **RAG Infrastructure**: Context-aware support using document segments.
- **Mermaid.js Support**: Automatic generation of flowcharts and diagrams within notes.

## License
This project is licensed under the terms of the LICENSE file included in the repository.
