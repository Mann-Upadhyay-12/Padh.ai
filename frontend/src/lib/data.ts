export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon?: string;
}

export interface NavSection {
  id:string;
  title?: string;
  items: NavItem[];
}

export interface ContentCard {
  id: string;
  title: string;
  category: string;
  image: string;
  href: string;
  date?: string;
  readTime?: string;
  description?: string;
  progress?: number;  
  topics?: number;
}

export interface PromptSuggestion {
  id: string;
  text: string;
}


export interface Course {
  id: string;
  name: string;  
  description?: string;
  visibility: 'private' | 'shared_link' | 'public' | 'protected';
  session_code?: string;
  shareId?: string;
  progress: number;  
  topics: Topic[];
}

export interface Participant {
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  profile_picture_url?: string;
}

export interface UserProfile {
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  bio?: string;
  profile_picture_url?: string;
  courses: Course[];
}

export interface Topic {
  id: string;
  name: string;  
  orderIndex: number;
  progress: 'not_started' | 'in_progress' | 'completed';
  pdfs: PDF[];
  summary?: Summary;
  notes: Note[];
}

export interface PDF {
  id: string;
  filename: string;
  url: string;  
  pages: number;
  sections?: any[];
  source_type?: 'pdf' | 'video';
}

export interface Summary {
  id: string;
  content: string;  
  generatedAt: string;
}

export interface Note {
  id: string;
  content: string;
  type: 'text' | 'ai_chat';
  createdAt: string;
}

export interface Cycle {
  id: string;
  topicsCovered: number;
  totalTopics: number;
  readyForTest: boolean;
  test?: Test;
}

export interface Test {
  id: string;
  questions: Question[];
  score?: number;
  completedAt?: string;
}

export interface Question {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  userAnswer?: number;
}

export interface Aid {
  id:string;
  type: 'mindmap' | 'flashcard';
  content: any;  
}

export interface Feedback {
  wrongs: { qIndex: number; explanation: string }[];
}

export interface AidSummary {
  id: string;
  type: 'flashcard' | 'quiz' | 'mindmap';
  title: string;
  count: number;  
  href: string;  
  preview?: string;  
}



export const navigationData: NavSection[] = [
  {
    id: "main",
    items: [
      { id: "home", label: "Home", href: "/" },
      { id: "research", label: "Research", href: "/research" },
      { id: "library", label: "My Courses", href: "/library" },
    ],
  },
  {
    id: "features",
    items: [
      { id: "flashcards", label: "Flashcards", href: "/flashcards" },
      { id: "quizzes", label: "Practice Quizzes", href: "/quizzes" },
      { id: "summaries", label: "Summaries", href: "/summaries" },
      { id: "notes", label: "Notes", href: "/notes" },
    ],
  },
  {
    id: "resources",
    items: [
      { id: "saved", label: "Saved Items", href: "/saved" },
      { id: "history", label: "Chat History", href: "/history" },
      { id: "settings", label: "Settings", href: "/settings" },
    ],
  },
];
export const ModenavigationData: NavSection[] = [
  {
    id: "Modes",
    items: [
      { id: "research", label: "reseach", href: "/" },
      { id: "focus", label: "focus", href: "/mode/focus" },
      { id: "work", label: "Work", href: "/mode/work" },
      { id: "Test", label: "Test", href: "/mode/test" },
    ],
  },
];


export const promptSuggestions: PromptSuggestion[] = [
  { id: "summarize", text: "Summarize this document" },
  { id: "explain", text: "Explain this concept" },
  { id: "quiz", text: "Create a quiz" },
  { id: "flashcards", text: "Generate flashcards" },
  { id: "notes", text: "Take notes" },
];


export const featuredCards: ContentCard[] = [
  {
    id: "card-1",
    title: "Introduction to Machine Learning",
    category: "Computer Science",
    image: "https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=800&auto=format&fit=crop",
    href: "/@me/content/ml-intro",
    date: "Dec 10, 2024",
    readTime: "8 min min read",
    description: "A comprehensive guide to getting started with machine learning",
    progress: 5,
  },
  {
    id: "card-2",
    title: "Quantum Physics Fundamentals",
    category: "Physics",
    image: "https://images.unsplash.com/photo-1635070041078-ebec7560ff3e?w=800&auto=format&fit=crop",
    href: "/@me/content/quantum-physics",
    date: "Dec 9, 2024",
    readTime: "12 min read",
    description: "Understanding the basics of quantum mechanics",
    progress: 5,
  },
  {
    id: "card-3",
    title: "Advanced Calculus Techniques",
    category: "Mathematics",
    image: "https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&auto=format&fit=crop",
    href: "/@me/content/calculus",
    date: "Dec 8, 2024",
    readTime: "10 min read",
    description: "Master advanced integration and differentiation",
    progress: 5,
  },
  {
    id: "card-4",
    title: "Modern European History",
    category: "History",
    image: "https://images.unsplash.com/photo-1461360370896-922624d12aa1?w=800&auto=format&fit=crop",
    href: "/@me/content/european-history",
    date: "Dec 7, 2024",
    readTime: "15 min read",
    description: "Key events that shaped modern Europe",
    progress: 5,
  },
  {
    id: "card-5",
    title: "Organic Chemistry Reactions",
    category: "Chemistry",
    image: "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=800&auto=format&fit=crop",
    href: "/@me/content/organic-chem",
    date: "Dec 6, 2024",
    readTime: "11 min read",
    description: "Essential organic chemistry reaction mechanisms",
    progress: 5,
  },
];


export const recentCards: ContentCard[] = [
  {
    id: "recent-1",
    title: "Biology: Cell Structure",
    category: "Biology",
    image: "https://images.unsplash.com/photo-1576086213369-97a306d36557?w=800&auto=format&fit=crop",
    href: "/@me/content/cell-structure",
    date: "Dec 11, 2024",
    readTime: "6 min read",
    progress: 5,
  },
  {
    id: "recent-2",
    title: "Spanish Grammar Essentials",
    category: "Languages",
    image: "https://images.unsplash.com/photo-1543109740-4bdb38fda756?w=800&auto=format&fit=crop",
    href: "/@me/content/spanish-grammar",
    date: "Dec 10, 2024",
    readTime: "9 min read",
    progress: 5,
  },
  {
    id: "recent-3",
    title: "Economics: Supply & Demand",
    category: "Economics",
    image: "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=800&auto=format&fit=crop",
    href: "/@me/content/economics",
    date: "Dec 9, 2024",
    readTime: "7 min read",
    progress: 5,
  },
];

export const questions: Question[] = [
  {
    id: "q1",
    question: "What is the capital of France?",
    options: ["Berlin", "Madrid", "Paris", "Lisbon"],
    correctIndex: 2,
  },
  {
    id: "q2",
    question: "Who wrote 'Hamlet'?",
    options: ["Tolstoy", "Shakespeare", "Hemingway", "Fitzgerald"],
    correctIndex: 1,
  },
  {
    id: "q3",
    question: "What is 2 + 2?",
    options: ["3", "4", "5", "22"],
    correctIndex: 1,
  },
  {
    id: "q4",
    question: "Which planet is known as the Red Planet?",
    options: ["Earth", "Mars", "Jupiter", "Venus"],
    correctIndex: 1,
  },
  {
    id: "q5",
    question: "What language is primarily used for styling web pages?",
    options: ["JavaScript", "HTML", "Python", "CSS"],
    correctIndex: 3,
  },
];


export interface CourseCohort {
  course_cohort_id: string;
  teacher_id: string;
  college_id: string;
  title: string;
  description?: string;
  course_cohort_code: string;
  course_cohort_type: string;
  status: string;
  is_public: boolean;
  visibility?: string;
  student_count?: number;
  document_count?: number;
}



async function authFetch(url: string, options: RequestInit = {}) {
  let token = localStorage.getItem('access_token');
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response = await fetch(url, { ...options, headers });

  if (response.status === 401) {
    
    const refreshToken = localStorage.getItem('refresh_token');
    if (refreshToken) {
      try {
        const refreshResponse = await fetch('/api/auth/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: refreshToken }),
        });

        if (refreshResponse.ok) {
          const data = await refreshResponse.json();
          localStorage.setItem('access_token', data.access_token);
          localStorage.setItem('refresh_token', data.refresh_token);
          
          
          headers.set('Authorization', `Bearer ${data.access_token}`);
          response = await fetch(url, { ...options, headers });
        } else {
          
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          localStorage.removeItem('user_details');
          
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        }
      } catch (err) {
        console.error('Refresh token error:', err);
      }
    }
  }

  return response;
}


export async function getRecommendations(userId: string): Promise<any[]> {
  try {
    const response = await authFetch(`/api/analytics/users/${userId}/recommendations`);
    if (!response.ok) return [];
    return await response.json();
  } catch (error) {
    console.error('Error fetching recommendations:', error);
    return [];
  }
}

export async function getUserStats(userId: string): Promise<{
  streak: number;
  studyTime: number;
  modulesMastered: number;
}> {
  try {
    const response = await authFetch(`/api/analytics/users/${userId}/stats`);
    if (!response.ok) return { streak: 0, studyTime: 0, modulesMastered: 0 };
    const data = await response.json();
    return {
      streak: data.current_streak_days || 0,
      studyTime: Math.round((data.total_study_time_minutes || 0) / 60),
      modulesMastered: data.topics_mastered_count || 0,
    };
  } catch (error) {
    console.error('Error fetching user stats:', error);
    return { streak: 0, studyTime: 0, modulesMastered: 0 };
  }
}

export async function getUserCourses(): Promise<Course[]> {
  const userStr = localStorage.getItem('user_details');
  if (!userStr) return [];
  const user = JSON.parse(userStr);
  const userId = user.id;

  try {
    
    const createdPromise = authFetch(`/api/sessions/teacher/${userId}/cohorts`);
    
    
    const enrolledPromise = authFetch(`/api/sessions/student/${userId}/enrollments`);
    
    const [createdRes, enrolledRes] = await Promise.all([createdPromise, enrolledPromise]);
    
    let allCohorts: CourseCohort[] = [];
    
    if (createdRes.ok) {
      const created = await createdRes.json();
      allCohorts = [...allCohorts, ...created];
    }
    
    if (enrolledRes.ok) {
      const enrolled = await enrolledRes.json();
      
      const createdIds = new Set(allCohorts.map(s => s.course_cohort_id));
      const filteredEnrolled = enrolled.filter((s: CourseCohort) => !createdIds.has(s.course_cohort_id));
      allCohorts = [...allCohorts, ...filteredEnrolled];
    }

    
    return allCohorts.map(s => ({
      id: s.course_cohort_id,
      name: s.title,
      description: s.description,
      visibility: (s.visibility || (s.is_public ? 'public' : 'private')) as Course['visibility'],
      session_code: s.course_cohort_code,
      progress: 0, 
      topics: [] 
    }));
  } catch (error) {
    console.error('Error fetching courses/cohorts:', error);
    return [];
  }
}

export async function getCohortParticipants(cohortId: string): Promise<Participant[]> {
  const response = await authFetch(`/api/sessions/course/cohorts/${cohortId}/participants`);
  if (!response.ok) return [];
  const data = await response.json();
  return data.participants || [];
}

export async function getCohortDocuments(cohortId: string): Promise<any[]> {
  const response = await authFetch(`/api/sessions/course/cohorts/${cohortId}/documents`);
  if (!response.ok) return [];
  return await response.json();
}

export async function getCohortTelemetrics(cohortId: string): Promise<any> {
  const response = await authFetch(`/api/sessions/course/cohorts/${cohortId}/telemetrics`);
  if (!response.ok) return { students: [], average_completion: 0 };
  return await response.json();
}

export async function uploadDocument(formData: FormData): Promise<any> {
  let token = localStorage.getItem('access_token');
  const headers = new Headers();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch('/api/pdf/upload', {
    method: 'POST',
    headers,
    body: formData
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Upload failed');
  }

  return await response.json();
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    const userRes = await authFetch(`/api/auth/users/${userId}`);
    if (!userRes.ok) return null;
    const userData = await userRes.json();

    const coursesRes = await authFetch(`/api/sessions/teacher/${userId}/cohorts`);
    const coursesData = coursesRes.ok ? await coursesRes.json() : [];

    const mappedCourses: Course[] = coursesData.map((s: CourseCohort) => ({
      id: s.course_cohort_id,
      name: s.title,
      description: s.description,
      visibility: (s.visibility || (s.is_public ? 'public' : 'private')) as Course['visibility'],
      session_code: s.course_cohort_code,
      progress: 0,
      topics: []
    }));

    return {
      user_id: userData.user_id,
      first_name: userData.first_name,
      last_name: userData.last_name,
      email: userData.email,
      role: userData.role,
      bio: userData.bio,
      profile_picture_url: userData.profile_picture_url,
      courses: mappedCourses
    };
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return null;
  }
}

export async function getDocumentQuestions(documentId: string): Promise<Question[]> {
  try {
    const response = await authFetch(`/api/questions/documents/${documentId}`);
    if (!response.ok) return [];
    const data = await response.json();
    
    
    return data.map((q: any) => ({
      id: q.question_id,
      question: q.question_text,
      options: q.options || [],
      correctIndex: q.options ? q.options.indexOf(q.correct_answer) : -1,
      explanation: q.explanation
    }));
  } catch (error) {
    console.error('Error fetching document questions:', error);
    return [];
  }
}

export async function getTopicData(courseSlug: string, topicSlug: string): Promise<{
  course: Course;
  topic: Topic;
  cycle: Cycle;
  test?: Test;
  aids?: Aid[];
  feedback?: Feedback;
}> {
  try {
    const response = await authFetch(`/api/content/topics/${topicSlug}?course_name=${encodeURIComponent(courseSlug)}`);
    if (!response.ok) throw new Error('Failed to fetch topic data');
    return await response.json();
  } catch (error) {
    console.error('Error fetching topic data:', error);
    throw error;
  }
}

export async function updateProgress(courseSlug: string, topicSlug: string, newProgress: Topic['progress']): Promise<Course> {
  const response = await authFetch(`/api/content/progress`, {
    method: 'POST',
    body: JSON.stringify({ courseSlug, topicSlug, progress: newProgress })
  });
  return await response.json();
}

export async function addNote(courseSlug: string, topicSlug: string, note: Omit<Note, 'id' | 'createdAt'>): Promise<Note> {
  const response = await authFetch(`/api/content/notes`, {
    method: 'POST',
    body: JSON.stringify({ courseSlug, topicSlug, ...note })
  });
  return await response.json();
}

export async function generateTest(courseSlug: string, topicSlug: string): Promise<Test> {
  const response = await authFetch(`/api/content/test/generate`, {
    method: 'POST',
    body: JSON.stringify({ courseSlug, topicSlug })
  });
  return await response.json();
}

export async function submitTest(testId: string, answers: number[]): Promise<{ score: number; feedback: Feedback; aids: Aid[] }> {
  const response = await authFetch(`/api/content/test/submit`, {
    method: 'POST',
    body: JSON.stringify({ testId, answers })
  });
  return await response.json();
}

export async function getCourseAids(courseId: string): Promise<AidSummary[]> {
  const response = await authFetch(`/api/content/courses/${courseId}/aids`);
  return await response.json();
}

export async function createCourseCohort(data: { title: string, description?: string, college_id: string, teacher_id: string, is_public?: boolean, course_cohort_type?: string }): Promise<CourseCohort> {
  const response = await authFetch('/api/sessions/course/cohorts', {
    method: 'POST',
    body: JSON.stringify(data)
  });
  if (!response.ok) throw new Error('Failed to create cohort');
  return await response.json();
}

export async function getCourseCohorts(teacherId: string): Promise<CourseCohort[]> {
  const response = await authFetch(`/api/sessions/teacher/${teacherId}/cohorts`);
  if (!response.ok) throw new Error('Failed to fetch teacher cohorts');
  return await response.json();
}

export async function enrollInCohort(studentId: string, cohortCode: string): Promise<any> {
  const response = await authFetch('/api/sessions/enroll', {
    method: 'POST',
    body: JSON.stringify({ student_id: studentId, course_cohort_code: cohortCode })
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Failed to enroll');
  }
  return await response.json();
}

export async function getStudentEnrollments(studentId: string): Promise<CourseCohort[]> {
  const response = await authFetch(`/api/sessions/student/${studentId}/enrollments`);
  if (!response.ok) throw new Error('Failed to fetch enrollments');
  return await response.json();
}

