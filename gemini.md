# Padh.ai Development Plan

This file outlines the tasks to transform this project into a full-featured, reusable AI website template.

## Phase 1: Core Functionality & Bug Fixes ✅

- [x] **Fix `auth_service` Restart Loop**
  - [x] Inspect `auth_service` container logs to identify the crash reason.
  - [x] Analyze the service's source code and configuration based on the error.
  - [x] Apply a fix to stabilize the service.
  - [x] Verify the `auth_service` is running and healthy.
- [x] **Implement Real Auth System**
  - [x] JWT-based authentication (HS256) with refresh tokens.
  - [x] Google OAuth integration.
  - [x] Email verification event publishing.

## Phase 2: UI/UX Refinement ✅

- [x] **Replace Sidebar with Tabbed Interface**
  - [x] Identify and remove the old sidebar component from the main layout.
  - [x] Integrate a tab component into the right-hand pane.
  - [x] Move the "Chat/Summary" view into the first tab.
  - [x] Create placeholder tabs for "Notes," "Quiz," "Flash Cards," etc.

- [x] **Improve Layout and Flow**
  - [x] Implement a true "mode-based" layout (Focus, Work, Test).
  - [x] Create a dedicated dashboard for logged-in users (Home/Library).
  - [ ] Design and implement the "study flow" (e.g., triggering a quiz after N topics).

## Phase 3: Foundational Template Features

- [x] **Enhance User Management**
  - [x] Real auth flow integrated into frontend.
  - [ ] User profile management and settings.
- [ ] **Implement Billing & Subscriptions**
- [ ] **Implement Cost-Optimized AI Automation**
  - [ ] **Canonical Extraction:** Automate "Master Summary" generation for large PDF blocks (50 pages) using high-reasoning models.
  - [ ] **Personalization Adapter:** Implement logic to transform master summaries into student-specific notes using cheaper "Flash" models.
  - [ ] **Global Question Bank:** Generate a document-wide bank once and implement sampling logic for quizzes.
- [ ] **Add Vector Database for RAG (Retrieval-Augmented Generation)**

  - [x] RAG service scaffolded in backend.
  - [ ] Vector indexing pipeline for document segments.

## Phase 4: Advanced Features & Polish

- [ ] **Build an Analytics Dashboard**
  - [ ] `analytics-service` implementation.
  - [ ] Frontend visualization for student progress.
- [x] **Modularize AI Services**
  - [x] Refactored AI logic into dedicated services (Notes, Questions, Evaluator, RAG).
  - [x] Integrated Celery for async AI task execution.

## Phase 5: Teacher Dashboard & Telemetry

- [ ] **Implement Teacher Role Logic**
  - [ ] Enable `teacher` role access in API Gateway.
  - [ ] Create teacher-specific navigation and layout.
- [ ] **Build Telemetry Dashboard**
  - [ ] Integrate reading progress data into a classroom-wide view.
  - [ ] Implement "Mastery Heatmaps" and "At-Risk" student flagging.
- [ ] **Session Management UI**
  - [ ] UI for creating sessions and generating invite codes.
  - [ ] Document unlock scheduling interface.
