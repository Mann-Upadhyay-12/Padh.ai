# Frontend Logic: Focus Mode & Scroll Tracking

## How it Works

1.  **PDF Rendering:** Uses `pdf.js` to render the document in a custom container.
2.  **Scroll Detection:** The `handleScroll` function in `PDFViewer` monitors the `scrollTop` and `scrollHeight`.
3.  **Active Section Tracking:** It maps the scroll percentage to the document structure (sections) stored in the database.
4.  **Scroll Speed Tracking:** 
    *   Calculates pixels scrolled per second.
    *   Converts this to a rough "words per second" estimate (approx 0.33 words/px).
    *   If the user scrolls faster than 5000px/s (approx 5 pages/sec) over a meaningful section, it triggers a `scrollSpeedAlert`.
5.  **Attention Checks:** When an alert is triggered, the frontend calls the AI backend (`/api/v1/ai/attention-check`) to generate a contextual question based on the content the user just zoomed past.
6.  **Progress Heartbeat:** Every 5 seconds during an active focus session, the frontend sends a heartbeat to the `reading-progress-service` to update the total study time and completion percentage.

## Critical Endpoints

*   `POST /api/progress/update`: Updates completion % and session focus time.
*   `POST /api/v1/ai/attention-check`: Generates a quick quiz for fast-scrollers.
*   `POST /api/v1/ai/verify-flashcard`: Used to semantic grade the student's response to the attention check.
