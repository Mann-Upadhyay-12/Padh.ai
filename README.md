# Padh.ai

An AI study platform. A student uploads a PDF or video, the platform splits it into sections, embeds them, and builds study aids on top: a tutor chat grounded in the document, notes, flashcards, mind maps and quizzes. While the student reads, the reader tracks which section is on screen and how fast they scroll, and asks an attention-check question when they skim.

## What it does

- **Document processing.** Uploads are parsed, split into sections and embedded by a Celery worker. The worker also writes a one-off "master summary" of each document.
- **Tutor chat (RAG).** A question is embedded, the closest sections of that document are fetched from PostgreSQL with pgvector (cosine distance over `vector(1536)` columns), and the LLM answers from those sections with citations.
- **Study aids.** Notes, flashcards, mind maps and quizzes, generated from the stored master summary when one exists.
- **Reading telemetry.** Focus Mode measures scroll position and speed in the browser. It reports the current section and the position inside it every 5 seconds, and a fast scroll past a section triggers an attention check.
- **Teacher dashboard.** Analytics and mastery views for a cohort.

## Architecture

```mermaid
flowchart LR
    Browser["React frontend<br/>(Vite, TypeScript)"] --> Nginx["nginx :3000"]
    Nginx --> GW["API gateway :5000<br/>Node / Express<br/>JWT auth, routing"]

    subgraph Services
        AUTH["auth-service :8004"]
        AI["AI engine (backend/) :8000<br/>FastAPI + LangChain"]
        DOC["document-processing :8007"]
        WORKER["document worker<br/>Celery"]
        PDF["pdf-hosting :8010<br/>Go"]
        Q["question-service :8011<br/>REST + WebSocket"]
        RP["reading-progress :8012"]
        SESS["session-service :8013"]
        MAIL["mail-service :8009"]
        AN["analytics-service :8006"]
    end

    GW -->|/api/auth| AUTH
    GW -->|/api/v1/ai| AI
    GW -->|/api/content| AUTH
    GW -->|/api/pdfs| DOC
    GW -->|/api/pdfs| PDF
    GW -->|/api/questions| Q
    GW -->|/api/progress| RP
    GW -->|/api/sessions| SESS
    RP -->|HTTP: section changed| SESS

    DOC -->|enqueue process_document| REDIS[("Redis<br/>Celery broker, cache")]
    REDIS --> WORKER

    PG[("PostgreSQL 17 + pgvector<br/>app, analytics, events DBs")]
    AI --> PG
    WORKER --> PG
    AUTH --> PG
    Q --> PG
    RP --> PG
    SESS --> PG
    AN --> PG
```

### RabbitMQ topology

```mermaid
flowchart LR
    SESS["session-service"] -->|section.changed| EX{{"padhai_events<br/>topic exchange, durable"}}
    EX -->|section.changed| QQ[["question_service_queue<br/>durable, prefetch 10"]]
    QQ --> Q["question-service"]
    Q -->|ai.questions.generate| EX
    Q -->|questions.ready| EX
    EX -.->|no queue bound| X1(("dropped"))

    AUTH["auth-service"] -->|email.send| DEF{{"default exchange"}}
    DEF --> MQ[["email.send<br/>durable"]]
    MQ --> MAIL["mail-service → SMTP"]
```

What happens on a section change: the reader reports progress, `reading-progress` detects that the section changed and tells `session-service`, which publishes `section.changed`. `question-service` consumes it. If the section already has questions it notifies the student over WebSocket; if not it publishes `ai.questions.generate`.

### Current state, honestly

| Piece | State |
|---|---|
| Gateway, auth, document processing + worker, AI engine, question, reading-progress, session, mail, pdf-hosting, analytics | Implemented |
| `section.changed` → question-service, `email.send` → mail-service | Publisher and consumer both exist |
| `ai.questions.generate`, `questions.ready` | **Published, but nothing consumes them.** No queue is bound to these routing keys, so RabbitMQ drops the messages. Questions are generated through the HTTP path (`/api/v1/ai`) instead |
| `event-bus-service` (:8008), `notification-service` (:8005) | Stubs: a health endpoint and placeholder data |
| `services/ai-service` | Empty. The AI engine lives in `backend/` |
| Reading progress on the server | Stores the current section, completion percentage and last-read time. The within-section scroll position is validated but not stored |
| Automated tests | None in this repository |

### How LLM calls are kept down

Two things in the code avoid repeated LLM calls:

- The worker writes a master summary once per document. The gateway feeds that summary to note generation instead of the raw document (`api-gateway/src/routes/ai-proxy.js`).
- Questions belong to a section, not to a student. Attention checks and section quizzes reuse stored questions and only call the LLM when a section has none (`backend/app/services/attention_service.py`, `services/question-service/app/services/question_checker.py`).

This repository contains no benchmark of the resulting saving.

## Running it

Needs Docker with Compose.

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- API gateway: http://localhost:5000
- RabbitMQ management: http://localhost:15672 (guest / guest)

The AI engine reads its provider from `PRIMARY_PROVIDER` (`ollama`, `openai` or `gemini`). Compose defaults to `ollama`, which expects an Ollama server on the host. For OpenAI or Gemini set `OPENAI_API_KEY` or `GEMINI_API_KEY`. Embeddings use OpenAI `text-embedding-3-small` when the provider is `openai` and Gemini `embedding-001` otherwise, so tutor chat needs one of those two keys.

`start-local.sh` runs the services directly on the host against `docker-compose-infra.yml` (Postgres, Redis, RabbitMQ only). It expects a Python virtualenv at `.venv` with every service's `requirements.txt` installed, and built binaries for the two Go services.

## Tech stack

- **Frontend:** React, TypeScript, Tailwind CSS, Vite
- **Gateway:** Node.js, Express
- **Services:** Python (FastAPI, Celery, LangChain, Prisma, SQLAlchemy), Go
- **Data:** PostgreSQL 17 with pgvector, Redis
- **Messaging:** RabbitMQ (aio-pika), Celery on Redis
- **Infrastructure:** Docker Compose, nginx

## License

MIT
