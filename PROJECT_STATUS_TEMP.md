# Project Status: Padh.ai

> **Last Updated:** March 2026  
> **Model:** B2B2C — Sold to colleges, used by teachers & students  
> **Stack:** React/TS (Vite) · Express API Gateway · FastAPI · Python/Celery · Go · PostgreSQL · Redis · RabbitMQ

---

## What is Padh.ai?

Padh.ai is a microservices-based learning platform for colleges. Teachers create **sessions** (batch/cohort-based), upload documents and video lectures, and assign quizzes. Students study the material, their reading attention is tracked via PDF scroll behavior, and the AI generates personalized notes and questions based on their reading style preferences. The platform includes competitive learning via contests, a coin/gamification economy, and collaborative study groups.

### User Roles
| Role | Capabilities |
|------|-------------|
| **Teacher / Faculty** | Create sessions, upload documents & videos, create quizzes (objective + subjective), define AI marking schemes for subjective answers |
| **Student** | Study documents, get AI-generated personalized notes, take quizzes, join/create competitive study groups, earn coins |
| **Admin** | Platform management, college onboarding (future) |

---

## Architecture Overview

```mermaid
graph TD
    FE[React Frontend<br/>Vite + TypeScript] --> GW[API Gateway<br/>Express.js]

    GW --> AUTH[auth-service<br/>Python/FastAPI]
    GW --> DOC[document-processing-service<br/>Python/Celery]
    GW --> PDF[pdf-hosting-service<br/>Go]
    GW --> NOTIF[notification-service<br/>Go + WebSocket]
    GW --> ANALYTICS[analytics-service<br/>Python]
    GW --> QUESTION[question-service<br/>Python]
    GW --> SESSION[session-service<br/>Python]
    GW --> READING[reading-progress-service<br/>Python]
    GW --> MAIL[mail-service<br/>Python]

    AUTH --> PG[(PostgreSQL)]
    DOC --> PG
    SESSION --> PG
    QUESTION --> PG
    READING --> PG
    ANALYTICS --> PG

    DOC --> MQ[RabbitMQ<br/>Event Bus]
    AUTH --> MQ
    SESSION --> MQ
    MQ --> NOTIF
    MQ --> MAIL
    MQ --> EB[event-bus-service<br/>Python]

    AUTH --> REDIS[(Redis<br/>Sessions + Cache)]
    GW --> REDIS
```

---

## Current Progress

### Infrastructure ✅
- **Local Development**: Simplified `run.sh` orchestration script to start all microservices locally without Docker.
- **Environment**: Shared environment variables configured for local services to connect to host-running PostgreSQL, Redis, and RabbitMQ.
- **Service Management**: Background process management with log redirection to `logs/` directory.
- `run.sh` handles Prisma generation and concurrent service launching.

### API Gateway ✅
- Express-based gateway routing to all backend services
- **Hardened Uploads**: Disk-backed storage (`multer`) for memory-efficient 500MB+ file handling.
- **Media Proxy**: Authorized streaming for PDFs and Videos.

### Service Scaffolding ✅
All services have basic app structure initialized and are ready for local execution:

| Service | Language | Status |
|---------|----------|--------|
| `auth-service` | Python/FastAPI | **Core content logic complete** — handles topic/session merging. Needs real JWT. |
| `document-processing-service` | Python/FastAPI | **Upload pipeline complete** — uses background tasks for parsing. |
| `pdf-hosting-service` | Go | Scaffolded — basic serving ready. |
| `notification-service` | Go + WebSocket | Scaffolded — needs real impl |
| `analytics-service` | Python | Scaffolded |
| `event-bus-service` | Python | Scaffolded |
| `reading-progress-service` | Python | Scaffolded |
| `question-service` | Python | Scaffolded |
| `session-service` | Python | Scaffolded |
| `mail-service` | Python | Scaffolded |

### Frontend ✅
- Vite + React + TypeScript
- Shadcn UI components
- **Focus Mode**: Fully functional PDF and Video viewers with authorized fetching.
- **Upload System**: Axios-based progress tracking with background processing feedback.
- Auth hooks present (mock auth)
- API Gateway integration

### Database ✅
Full PostgreSQL schema is designed and deployed.

---

## Remaining Tasks

### Phase 1 — Core Identity & Access (High Priority)

- [x] **Real Auth Service** — JWT (HS256), access token (15min) + refresh token (7 days in Redis), register/login/refresh/verify-email endpoints
- [ ] **Email Verification Flow** — publish `email.send` event to RabbitMQ → mail-service consumes it
- [ ] **OAuth** — Google OAuth (schema already has `oauth_connections`)
- [?] **Role-Based Access Control** — `teacher` vs `student` vs `admin` roles at gateway middleware level
<!-- Done BUT like this always needs to be getting updated-->

---

### Phase 2 — Content & Document Management

- [x] **Large File Support** — API Gateway uses disk-storage; timeouts increased to 10m for 100MB+ files.
- [x] **Background Processing** — Parsing and section extraction moved to FastAPI BackgroundTasks to prevent request timeouts.
- [ ] **Session Service** — Deepen teacher session logic; currently using robust title/ID matching fallback.
- [x] **Secure Media Serving** — JWT injection into PDF.js and authorized Video Blob rendering.
- [ ] **Reading Progress Tracking** — **[FINISHING]** scroll-speed-aware progress (flag fast-scrollers, prompt re-read), update `reading_progress` table per student

---

### Phase 3 — AI Core Implementation (The "Brain")

- [ ] **Indexing & Concept Mapping** — Map document structural metadata to semantic concepts for "Mastery Tracking".
- [ ] **Personalized Note Engine** — Implement Markdown generation using the `[detail][tone][flags]` preference grammar.
- [ ] **Dynamic Question Generation** — Triggered after document completion; handles MCQ (Objective) and Subjective types.
- [ ] **Subjective Grading (AI Evaluator)** — Grade student answers against teacher-defined marking schemes with feedback.
- [ ] **Contextual Tutor Chat** — Document-scoped RAG (Retrieval-Augmented Generation) with citation support.

---

### Phase 4 — Real-time & Notifications

- [ ] **Notification Service** — WebSocket-based real-time alerts (Go), consume from RabbitMQ
- [ ] **Mail Service** — consume `email.send` events, send via SMTP/SES

---

### Phase 5 — Gamification & Competition

- [ ] **Coin Economy** — award/spend coins via DB functions, expose via API
- [ ] **Contests** — full contest lifecycle, leaderboard recalculation
- [ ] **Global Leaderboard** — scheduled recalculation jobs

---

### Phase 6 — Advanced AI & Optimization (Optional/Phase 2 AI)

- [ ] **Universal Library Search** — Cross-document RAG to find connections across the whole student library.
- [ ] **Video Chaptering** — Automatic timestamp and summary generation from lecture transcripts.
- [ ] **Attention Check Micro-Quizzes** — Pop-up questions triggered by "Flagged Scrollers" from the reading tracker.
- [ ] **Adaptive Learning Path** — "What Next?" recommendation engine based on genetics/mastery scores.
- [ ] **Semantic Flashcard Grading** — High-accuracy grading of typed flashcard responses.

---

## AI Implementation Requirements (For Dev)

### Backend (AI Services)
- [ ] **Model Orchestrator**: Logic to switch between models/providers via a single `.env` file.
- [ ] **RAG Infrastructure**: Simple vector indexing (or chunking strategy) to provide `context` segments for Chat and Search.
- [ ] **Prompt Management**: Template-based prompts for all 10 modules in the AI Spec.
- [ ] **Async Job Handling**: Ensure all AI calls are handled via Celery to avoid blocking the API Gateway.

### Frontend (Rendering)
- [ ] **Mermaid.js Integration**: To render flowcharts in generated notes.
- [ ] **Markdown Parser**: Custom handling for `FlashCard` and `HDL/Diagram` blocks.
- [ ] **UI Preference Capture**: Frontend toggle/settings to generate the `[detail][tone][flags]` string.

---

## Known Issues & Tech Debt

| Issue | Severity | Notes |
|-------|----------|-------|
| Mock auth in frontend | 🔴 High | Replace before any real testing |
| No teacher/faculty schema | 🔴 High | Core to the product's B2B2C model |
| BackgroundTasks vs Celery | 🟡 Medium | Heavy PDF parsing uses FastAPI tasks; should migrate to Celery for true scalability. |
| Disk Cleanup | 🟡 Medium | API Gateway temp `uploads/` folder needs a cleanup strategy. |
| `study_sessions` dual-use ambiguity | 🟡 Medium | Student sessions vs teacher session-batches are conflated |
| No migration tooling wired up | 🟡 Medium | Alembic exists in auth-service but not all services |
| No API versioning | 🟢 Low | Add `/v1/` prefix to all gateway routes |
