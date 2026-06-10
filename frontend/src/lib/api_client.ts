const API_BASE = "/api/v1/ai";

export const api = {
  
  generateNotes: async (raw_content: string, preferences: any, custom_prompt?: string, document_id?: string) => {
    const res = await fetch(`${API_BASE}/generate-notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ raw_content, preferences, custom_prompt, document_id })
    });
    if (!res.ok) throw new Error("Failed to generate notes");
    return res.json();
  },

  
  generateQuestions: async (source_material: string, config: any) => {
    const res = await fetch(`${API_BASE}/generate-questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source_material, config })
    });
    if (!res.ok) throw new Error("Failed to generate questions");
    return res.json();
  },

  
  evaluateAnswer: async (question: string, marking_scheme: string, student_answer: string) => {
    const res = await fetch(`${API_BASE}/evaluate-answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, marking_scheme, student_answer })
    });
    if (!res.ok) throw new Error("Failed to evaluate answer");
    return res.json();
  },

  
  chatWithTutor: async (user_query: string, context: any) => {
    const res = await fetch(`${API_BASE}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_query, context })
    });
    if (!res.ok) throw new Error("Failed to chat with tutor");
    return res.json();
  },

  
  librarySearch: async (user_query: string, top_segments: any[]) => {
    const res = await fetch(`${API_BASE}/library-search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_query, top_segments })
    });
    if (!res.ok) throw new Error("Library search failed");
    return res.json();
  },

  
  verifyFlashcard: async (student_typed_answer: string, actual_answer: string) => {
    const res = await fetch(`${API_BASE}/verify-flashcard`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ student_typed_answer, actual_answer })
    });
    if (!res.ok) throw new Error("Failed to verify flashcard");
    return res.json();
  },

  
  getRecommendation: async (course_mastery: Record<string, number>, available_topics: string[]) => {
    const res = await fetch(`${API_BASE}/recommend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ course_mastery, available_topics })
    });
    if (!res.ok) throw new Error("Failed to get recommendation");
    return res.json();
  },

  
  generateVideoChapters: async (full_transcript: string) => {
    const res = await fetch(`${API_BASE}/generate-chapters`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_transcript })
    });
    if (!res.ok) throw new Error("Failed to generate video chapters");
    return res.json();
  },

  
  generateAttentionCheck: async (skipped_content: string, document_id?: string, section_id?: string) => {
    const res = await fetch(`${API_BASE}/attention-check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skipped_content, document_id, section_id })
    });
    if (!res.ok) throw new Error("Failed to generate attention check");
    return res.json();
  },

  
  indexDocument: async (document_title: string, source_type: string, structure: any[]) => {
    const res = await fetch(`${API_BASE}/index-document`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ document_title, source_type, structure })
    });
    if (!res.ok) throw new Error("Failed to index document");
    return res.json();
  },

  
  generateMindMap: async (topic: string) => {
    const res = await fetch(`${API_BASE}/generate-mindmap`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic })
    });
    if (!res.ok) throw new Error("Failed to generate mind map");
    return res.json();
  },

  
  generateFlashcards: async (topic: string, count: number = 5) => {
    const res = await fetch(`${API_BASE}/generate-flashcards`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, count })
    });
    if (!res.ok) throw new Error("Failed to generate flashcards");
    const result = await res.json();
    if (result.cards) {
      result.cards = result.cards.map((c: any) => ({
        question: c.front,
        answer: c.back
      }));
    }
    return result;
  },

  
  generateQuiz: async (topic: string, count: number = 5, difficulty: string = "medium") => {
    const res = await fetch(`${API_BASE}/generate-flashcards`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, count, type: "quiz", difficulty })
    });
    if (!res.ok) throw new Error("Failed to generate quiz");
    const result = await res.json();
    if (result.cards) {
      result.cards = result.cards.map((c: any) => ({
        question: c.front,
        answer: c.back
      }));
    }
    return result;
  },

  
  ingestSource: async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE}/ingest-source`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) throw new Error("Failed to ingest source document");
    return res.json();
  },
};




export type ArtifactType = "flashcards" | "mindmap" | "quiz";

export interface StoredArtifact {
  id: string;
  type: ArtifactType;
  courseId: string;
  topic: string;
  createdAt: string;
  data: any;
}

const STORAGE_KEY = "padhai_artifacts_v1";

function loadAllArtifacts(): StoredArtifact[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveArtifact(
  courseId: string,
  type: ArtifactType,
  topic: string,
  data: any
): StoredArtifact {
  const all = loadAllArtifacts();
  const artifact: StoredArtifact = {
    id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    courseId,
    topic,
    createdAt: new Date().toISOString(),
    data,
  };
  all.push(artifact);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  return artifact;
}

export function getArtifacts(courseId: string, type?: ArtifactType): StoredArtifact[] {
  return loadAllArtifacts()
    .filter(a => a.courseId === courseId && (!type || a.type === type))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function deleteArtifact(id: string): void {
  const updated = loadAllArtifacts().filter(a => a.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}
