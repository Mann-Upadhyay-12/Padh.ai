const API_BASE = "/api/v1/ai";

export const api = {
  // 1. Note Generation
  generateNotes: async (raw_content: string, preferences: any, custom_prompt?: string) => {
    const res = await fetch(`${API_BASE}/generate-notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ raw_content, preferences, custom_prompt })
    });
    if (!res.ok) throw new Error("Failed to generate notes");
    return res.json();
  },

  // 2. Question Generation 
  generateQuestions: async (source_material: string, config: any) => {
    const res = await fetch(`${API_BASE}/generate-questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source_material, config })
    });
    if (!res.ok) throw new Error("Failed to generate questions");
    return res.json();
  },

  // 3. Subjective Evaluator
  evaluateAnswer: async (question: string, marking_scheme: string, student_answer: string) => {
    const res = await fetch(`${API_BASE}/evaluate-answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, marking_scheme, student_answer })
    });
    if (!res.ok) throw new Error("Failed to evaluate answer");
    return res.json();
  },

  // 4. Context-Aware Tutor Chat
  chatWithTutor: async (user_query: string, context: any) => {
    const res = await fetch(`${API_BASE}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_query, context })
    });
    if (!res.ok) throw new Error("Failed tutor chat");
    return res.json();
  },

  // 5. Library Search
  librarySearch: async (user_query: string, top_segments: any[]) => {
    const res = await fetch(`${API_BASE}/library-search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_query, top_segments })
    });
    if (!res.ok) throw new Error("Failed library search");
    return res.json();
  },

  // 9. Semantic Flashcard Checker
  verifyFlashcard: async (student_typed_answer: string, actual_answer: string) => {
    const res = await fetch(`${API_BASE}/verify-flashcard`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ student_typed_answer, actual_answer })
    });
    if (!res.ok) throw new Error("Failed to verify flashcard");
    return res.json();
  },

  // 10. What Next Engine (Recommendation)
  getRecommendation: async (course_mastery: Record<string, number>, available_topics: string[]) => {
    const res = await fetch(`${API_BASE}/recommendation`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ course_mastery, available_topics })
    });
    if (!res.ok) throw new Error("Failed to get recommendation");
    return res.json();
  },

  // 11. Video Chapters
  generateVideoChapters: async (full_transcript: string) => {
    const res = await fetch(`${API_BASE}/video-chapters`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_transcript })
    });
    if (!res.ok) throw new Error("Failed to generate video chapters");
    return res.json();
  },

  // 12. Attention Check
  generateAttentionCheck: async (skipped_content: string) => {
    const res = await fetch(`${API_BASE}/attention-check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skipped_content })
    });
    if (!res.ok) throw new Error("Failed to generate attention check");
    return res.json();
  },

  // 13. Index Document
  indexDocument: async (document_title: string, source_type: string, structure: any[]) => {
    const res = await fetch(`${API_BASE}/index-document`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ document_title, source_type, structure })
    });
    if (!res.ok) throw new Error("Failed to index document");
    return res.json();
  },

  // 14. Mind Map Generation
  generateMindMap: async (topic: string) => {
    const res = await fetch(`${API_BASE}/generate-mindmap`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic })
    });
    if (!res.ok) throw new Error("Failed to generate mind map");
    return res.json();
  },

  // 15. Flashcards Generation
  generateFlashcards: async (topic: string, count: number = 5) => {
    const res = await fetch(`${API_BASE}/generate-flashcards`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, count })
    });
    if (!res.ok) throw new Error("Failed to generate flashcards");
    return res.json();
  },

  // 16. Ingest Source 
  ingestSource: async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE}/ingest-source`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) throw new Error("Failed to ingest source document");
    return res.json();
  }
};
