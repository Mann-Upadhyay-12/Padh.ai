# Project Status: Padh.ai

> **Last Updated:** April 2026  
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
- **Async Execution**: Celery is now integrated into `document-processing-service` and several backend AI services for robust async task handling.

### API Gateway ✅
- Express-based gateway routing to all backend services
- **Hardened Uploads**: Disk-backed storage (`multer`) for memory-efficient 500MB+ file handling.
- **Media Proxy**: Authorized streaming for PDFs and Videos.
- **RBAC Middleware**: Fully functional role-based access control (`teacher`, `student`, `admin`).

### Service Scaffolding & Core Logic ✅
All services have basic app structure initialized; core logic for auth and progress is complete:

| Service | Language | Status |
|---------|----------|--------|
| `auth-service` | Python/FastAPI | **Complete** — JWT (HS256), Refresh tokens in Redis, Google OAuth, and Email event publishing. |
| `document-processing-service` | Python/Celery | **Complete** — Upload pipeline and Celery-based parsing/section extraction. |
| `reading-progress-service` | Python/FastAPI | **Complete** — Scroll-speed-aware progress tracking and completion logic. |
| `pdf-hosting-service` | Go | Scaffolded — basic serving ready. |
| `notification-service` | Go + WebSocket | Scaffolded — basic structure ready. |
| `analytics-service` | Python | Scaffolded |
| `event-bus-service` | Python | Scaffolded |
| `question-service` | Python | Scaffolded/Core Logic WIP — AI question generation logic present. |
| `session-service` | Python | **Complete** — Session management and teacher telemetrics fully implemented. |
| `mail-service` | Python | Scaffolded — consumes `email.send` events. |

### Frontend ✅
- Vite + React + TypeScript
- Shadcn UI components
- **Teacher Command Center**: Fully functional Teacher Dashboard with mastery heatmaps, at-risk student alerts, and subjective grading review.
- **Focus Mode**: Fully functional PDF and Video viewers with authorized fetching.
- **Upload System**: Axios-based progress tracking with background processing feedback.
- **Auth System**: Integrated with real `auth-service` JWT flow.
- API Gateway integration

### Database ✅
Full PostgreSQL schema is designed and deployed using Prisma across services.

---

## Remaining Tasks

### Phase 1 — Core Identity & Access (High Priority) ✅
- [x] **Real Auth Service** — JWT (HS256), access token (15min) + refresh token (7 days in Redis), register/login/refresh/verify-email endpoints
- [x] **Email Verification Flow** — publish `email.send` event to RabbitMQ → mail-service consumes it
- [x] **OAuth** — Google OAuth implemented in `auth-service`
- [x] **Role-Based Access Control** — `teacher` vs `student` vs `admin` roles at gateway middleware level

---

### Phase 2 — Content & Document Management
- [x] **Large File Support** — API Gateway uses disk-storage; timeouts increased to 10m for 100MB+ files.
- [x] **Background Processing** — Parsing and section extraction migrated to Celery for true scalability.
- [ ] **Session Service** — Deepen teacher session logic; currently using robust title/ID matching fallback.
- [x] **Secure Media Serving** — JWT injection into PDF.js and authorized Video Blob rendering.
- [x] **Reading Progress Tracking** — Scroll-speed-aware progress (flag fast-scrollers, prompt re-read), update `reading_progress` table per student.

---

### Phase 3 — AI Core Implementation (The "Brain")
- [ ] **Canonical Extraction Pipeline** — Implement "Generate Once, Use Many" logic. Extract high-density "Master Summaries" from document blocks (up to 50 pages) to serve as the base context for all students.
- [ ] **Indexing & Concept Mapping** — Map document structural metadata to semantic concepts for "Mastery Tracking".
- [ ] **Personalized Note Engine** — Implement lightweight adapter logic. Transform "Master Summaries" into personalized notes using `[detail][tone][flags]` via cheaper models (e.g., Gemini Flash).
- [ ] **Global Question Banking** — Generate a comprehensive question bank per document once; sample from this bank for individual student quizzes to avoid repetitive generation costs.
- [ ] **Subjective Grading (AI Evaluator)** — Grade student answers against teacher-defined marking schemes with feedback.
- [ ] **Contextual Tutor Chat** — Document-scoped RAG using the Canonical Summary and indexed chunks for citation support.

---

### Phase 4 — Real-time & Notifications
- [ ] **Notification Service** — WebSocket-based real-time alerts (Go), consume from RabbitMQ
- [ ] **Mail Service** — consume `email.send` events, send via SMTP/SES (fully implement sender logic)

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

### Phase 7 — Teacher Command Center (Faculty Dashboard)
- [x] **Classroom Telemetrics** — Real-time dashboard showing student reading progress and average session completion.
- [x] **Mastery Heatmaps** — Visual map showing which specific document sections or concepts the entire class is struggling with (implemented with mock data for presentation).
- [x] **Subjective Grading Review** — Interface for teachers to review AI-suggested grades for subjective answers and provide manual overrides.
- [x] **Engagement Alerts** — Automatic flagging of "At-Risk" students (e.g., high "Flagged Scroller" count, low login frequency).
- [x] **Session & Unlock Management** — UI to manage documents in a session and generate invite codes.

---

## AI Implementation Requirements (For Dev)

### Backend (AI Services)
- [ ] **Cost-Optimization Engine**: 
  - **Canonical Storage**: Store master summaries in `document_metadata` to avoid re-reading raw PDF text.
  - **Preference Hashing**: Cache generated notes/quizzes using `Hash(doc_id + section_id + preferences)` in Redis.
  - **Model Routing**: High-reasoning (Pro) for master extraction; High-speed (Flash) for personalization.
- [ ] **Model Orchestrator**: Logic to switch between models/providers via a single `.env` file.
- [ ] **RAG Infrastructure**: Vector indexing strategy for Chat and Search.
- [ ] **Prompt Management**: Template-based prompts for all 10 modules in the AI Spec.
- [x] **Async Job Handling**: AI calls are handled via Celery.

### Frontend (Rendering)
- [ ] **Mermaid.js Integration**: To render flowcharts in generated notes.
- [ ] **Markdown Parser**: Custom handling for `FlashCard` and `HDL/Diagram` blocks.
- [ ] **UI Preference Capture**: Frontend toggle/settings to generate the `[detail][tone][flags]` string.

---

## Known Issues & Tech Debt

| Issue | Severity | Notes |
|-------|----------|-------|
| Disk Cleanup | 🟡 Medium | API Gateway temp `uploads/` folder needs a cleanup strategy. |
| `study_sessions` dual-use ambiguity | 🟡 Medium | Student sessions vs teacher session-batches are conflated |
| No migration tooling wired up | 🟡 Medium | Alembic exists in some services but not globally unified |
| No API versioning | 🟢 Low | Add `/v1/` prefix to all gateway routes |
