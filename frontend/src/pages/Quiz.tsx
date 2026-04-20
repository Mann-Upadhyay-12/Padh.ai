import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "motion/react";
import { api, saveArtifact, getArtifacts, deleteArtifact, type StoredArtifact } from "@/lib/api_client";
import { getUserCourses } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  Sparkles, ChevronLeft, Trash2, Zap, Target,
  Clock, Activity, RotateCcw, CheckCircle2, XCircle,
  PlusCircle, ChevronRight, AlertCircle
} from "lucide-react";

interface QuizQuestion { question: string; answer: string; options?: string[] }
const DIFFICULTIES = [
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
] as const;

// ─── Quiz Session ─────────────────────────────────────────────────────────
function QuizSession({ quiz, onClose }: { quiz: StoredArtifact; onClose: () => void }) {
  const questions: QuizQuestion[] = quiz.data?.cards || quiz.data || [];
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<{ correct: boolean; time: number }[]>([]);
  const [startTime, setStartTime] = useState(Date.now());
  const [done, setDone] = useState(false);

  const current = questions[idx];
  const options = current?.options?.length
    ? current.options
    : [current?.answer, ...questions.filter((_, i) => i !== idx).map(q => q.answer).sort(() => Math.random() - 0.5).slice(0, 3)].sort(() => Math.random() - 0.5);

  const handleSelect = (opt: string) => {
    if (revealed) return;
    setSelected(opt); setRevealed(true);
    setResults(r => [...r, { correct: opt === current.answer, time: Date.now() - startTime }]);
  };

  const advance = () => {
    setSelected(null); setRevealed(false); setStartTime(Date.now());
    if (idx + 1 >= questions.length) setDone(true);
    else setIdx(i => i + 1);
  };

  const restart = () => { setIdx(0); setSelected(null); setRevealed(false); setResults([]); setStartTime(Date.now()); setDone(false); };

  if (done) {
    const correct = results.filter(r => r.correct).length;
    const pct = Math.round((correct / questions.length) * 100);
    const avgTime = Math.round(results.reduce((a, r) => a + r.time, 0) / results.length / 1000);
    return (
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="max-w-xl mx-auto flex flex-col items-center gap-8 py-16">
        <div className="w-24 h-24 rounded-full bg-muted border border-border flex items-center justify-center">
          <Zap className="w-10 h-10 text-primary" />
        </div>
        <div className="text-center">
          <h2 className="heading-2 mb-1">Assessment Complete</h2>
          <p className="text-muted-foreground text-sm capitalize">{quiz.topic}</p>
        </div>
        <div className="grid grid-cols-3 gap-4 w-full">
          <div className="text-center p-4 rounded-xl border border-border bg-card">
            <p className="text-3xl font-black text-primary">{pct}%</p>
            <p className="text-[10px] uppercase font-bold text-muted-foreground mt-0.5">Score</p>
          </div>
          <div className="text-center p-4 rounded-xl border border-border bg-card">
            <p className="text-3xl font-black">{correct}</p>
            <p className="text-[10px] uppercase font-bold text-muted-foreground mt-0.5">Correct</p>
          </div>
          <div className="text-center p-4 rounded-xl border border-border bg-card">
            <p className="text-3xl font-black">{avgTime}s</p>
            <p className="text-[10px] uppercase font-bold text-muted-foreground mt-0.5">Avg Time</p>
          </div>
        </div>
        {/* Breakdown */}
        <div className="w-full space-y-2">
          <p className="overline mb-3 text-center">Question Breakdown</p>
          {questions.map((q, i) => (
            <div key={i} className={cn("flex items-center gap-3 p-3 rounded-lg border text-sm bg-card shadow-none",
              results[i]?.correct ? "border-success/30" : "border-destructive/30")}>
              {results[i]?.correct
                ? <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
                : <XCircle className="w-4 h-4 text-destructive shrink-0" />}
              <span className="flex-1 truncate text-muted-foreground">{q.question}</span>
              <span className="text-[10px] font-mono font-bold text-muted-foreground">{Math.round(results[i]?.time / 1000)}s</span>
            </div>
          ))}
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="rounded-xl" onClick={restart}><RotateCcw className="w-4 h-4 mr-2" />Retry</Button>
          <Button className="rounded-xl btn-primary" onClick={onClose}>All Quizzes</Button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <button onClick={onClose} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors font-bold uppercase tracking-widest">
          <ChevronLeft className="w-3.5 h-3.5" /> All Quizzes
        </button>
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">{quiz.topic}</span>
        <span className="text-xs font-black text-muted-foreground">{idx + 1} / {questions.length}</span>
      </div>
      <Progress value={(idx / questions.length) * 100} className="h-1 rounded-full bg-muted" />

      <AnimatePresence mode="wait">
        <motion.div key={idx} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="space-y-4">
          {/* Question bubble */}
          <div className="p-6 rounded-xl border border-border bg-muted">
            <p className="overline mb-3 text-primary">Question {idx + 1}</p>
            <p className="text-lg font-bold leading-snug">{current.question}</p>
          </div>
          {/* MCQ options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {options.map((opt, i) => {
              const isCorrect = opt === current.answer;
              const isSelected = opt === selected;
              return (
                <button key={i} onClick={() => handleSelect(opt)}
                  className={cn(
                    "p-4 rounded-xl border-2 text-left text-sm font-semibold transition-all",
                    !revealed && "border-border bg-card hover:border-primary/50 hover:bg-muted",
                    revealed && isCorrect && "border-success bg-success/10 text-success",
                    revealed && isSelected && !isCorrect && "border-destructive bg-destructive/10 text-destructive",
                    revealed && !isSelected && !isCorrect && "border-border bg-muted opacity-40",
                  )}
                >
                  <span className="inline-flex items-center gap-2">
                    {revealed && isCorrect && <CheckCircle2 className="w-4 h-4 text-success" />}
                    {revealed && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-destructive" />}
                    {opt}
                  </span>
                </button>
              );
            })}
          </div>
          {revealed && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-between p-4 rounded-xl border border-border bg-muted">
              <p className="text-sm">
                <span className={cn("font-bold", selected === current.answer ? "text-success" : "text-destructive")}>
                  {selected === current.answer ? "✓ Correct!" : "✗ Incorrect"}
                </span>
                {selected !== current.answer && (
                  <span className="text-muted-foreground"> — Answer: <span className="font-bold text-foreground">{current.answer}</span></span>
                )}
              </p>
              <Button size="sm" className="h-9 rounded-xl font-bold btn-primary" onClick={advance}>
                {idx + 1 >= questions.length ? "Finish" : "Next"} <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ─── Gallery Card ─────────────────────────────────────────────────────────
function QuizCard({ quiz, onStart, onDelete }: { quiz: StoredArtifact; onStart: () => void; onDelete: () => void }) {
  const count = quiz.data?.cards?.length ?? quiz.data?.length ?? 0;
  const date = new Date(quiz.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="group p-5 rounded-xl border border-border bg-card hover:border-primary/40 transition-all shadow-none">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-muted border border-border flex items-center justify-center shrink-0">
          <Zap className="w-5 h-5 text-primary" />
        </div>
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md text-muted-foreground hover:text-destructive transition-all">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <h3 className="font-bold text-sm mb-1 capitalize group-hover:text-primary transition-colors">{quiz.topic}</h3>
      <div className="flex items-center gap-3 text-xs text-muted-foreground mb-5">
        <span className="flex items-center gap-1.5"><Target className="w-3 h-3" />{count} questions</span>
        <span className="flex items-center gap-1.5"><Clock className="w-3 h-3" />{date}</span>
      </div>
      <Button size="sm" className="w-full h-9 rounded-lg btn-primary font-semibold text-xs shadow-none" onClick={onStart}>
        Start Quiz
      </Button>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────
export default function Quiz({ params }: { params?: { courseId?: string } }) {
  const courseId = params?.courseId;
  const [, navigate] = useLocation();
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quizzes, setQuizzes] = useState<StoredArtifact[]>([]);
  const [activeQuiz, setActiveQuiz] = useState<StoredArtifact | null>(null);
  const [courseName, setCourseName] = useState('');

  const load = useCallback(() => {
    if (courseId) setQuizzes(getArtifacts(courseId, 'quiz'));
  }, [courseId]);

  useEffect(() => {
    load();
    if (courseId) getUserCourses().then(cs => setCourseName(cs.find(c => c.id === courseId)?.name || ''));
  }, [courseId, load]);

  const generate = async () => {
    if (!topic.trim() || !courseId) return;
    setGenerating(true); setError(null);
    try {
      const data = await api.generateQuiz(topic.trim(), count, difficulty);
      const artifact = saveArtifact(courseId, 'quiz', topic.trim(), data);
      setQuizzes(getArtifacts(courseId, 'quiz'));
      setTopic(''); setActiveQuiz(artifact);
    } catch (e: any) { setError(e.message || 'Generation failed. Is the AI backend running?'); }
    finally { setGenerating(false); }
  };

  if (activeQuiz) return (
    <div className="w-full pb-10">
      <div className="max-w-3xl mx-auto px-6 py-10">
        <QuizSession quiz={activeQuiz} onClose={() => { setActiveQuiz(null); load(); }} />
      </div>
    </div>
  );

  return (
    <div className="w-full pb-10">
      <div className="max-w-5xl mx-auto px-8 py-10">

        {/* Header */}
        <div className="flex items-start justify-between mb-10">
          <div>
            {courseName && (
              <button onClick={() => navigate(`/@me/content/${courseId}`)} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors mb-2 group">
                <ChevronLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" /> {courseName}
              </button>
            )}
            <p className="overline mb-1">Assessment</p>
            <h1 className="heading-1">Quizzes</h1>
            <p className="text-muted-foreground text-sm mt-1">AI-powered quizzes with instant feedback and performance breakdown.</p>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card shadow-none">
            <Zap className="w-5 h-5 text-primary" />
            <div>
              <p className="text-lg font-black text-primary">{quizzes.length}</p>
              <p className="overline leading-none">Quizzes</p>
            </div>
          </div>
        </div>

        {/* Generator Panel */}
        <div className="mb-10 p-6 rounded-xl border border-border bg-card shadow-none">
          <h2 className="heading-3 mb-1">Create New Quiz</h2>
          <p className="text-sm text-muted-foreground mb-5">Generate multiple-choice questions on any topic with adaptive difficulty.</p>
          <div className="space-y-4">
            <Input
              placeholder="e.g. Thermodynamics, The Cold War, Python Decorators..."
              value={topic} onChange={e => setTopic(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && generate()}
              className="h-12 rounded-lg text-sm border-border bg-background"
            />
            <div className="flex flex-wrap gap-4 items-center">
              {/* Count */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Questions:</span>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-muted border border-border">
                  {[5, 8, 10, 15].map(n => (
                    <button key={n} onClick={() => setCount(n)}
                      className={cn("h-8 w-8 rounded-md text-xs font-bold transition-all",
                        count === n ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              {/* Difficulty */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Difficulty:</span>
                <div className="flex gap-1.5 p-1 rounded-lg bg-muted border border-border">
                  {DIFFICULTIES.map(d => (
                    <button key={d.value} onClick={() => setDifficulty(d.value)}
                      className={cn("h-8 px-3 rounded-md text-xs font-bold transition-all",
                        difficulty === d.value
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground")}>
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
              <Button onClick={generate} disabled={generating || !topic.trim()} className="ml-auto h-12 px-6 rounded-lg font-bold btn-primary shrink-0">
                {generating
                  ? <span className="flex items-center gap-2"><div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />Generating...</span>
                  : <span className="flex items-center gap-2"><Sparkles className="w-4 h-4" />Generate Quiz</span>}
              </Button>
            </div>
            {error && (
              <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
                <p className="text-sm text-destructive font-semibold">{error}</p>
              </div>
            )}
          </div>
        </div>

        {/* Gallery */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="heading-3">Saved Quizzes</h2>
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{quizzes.length} total</span>
          </div>
          {quizzes.length === 0 ? (
            <div className="py-20 border border-dashed border-border rounded-xl text-center">
              <Zap className="w-10 h-10 text-muted-foreground/20 mx-auto mb-4" />
              <h3 className="text-lg font-bold mb-1">No quizzes yet</h3>
              <p className="text-sm text-muted-foreground">Create your first assessment above.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {quizzes.map(quiz => (
                <QuizCard key={quiz.id} quiz={quiz} onStart={() => setActiveQuiz(quiz)} onDelete={() => { deleteArtifact(quiz.id); load(); }} />
              ))}
              <button onClick={() => document.querySelector<HTMLInputElement>('input')?.focus()}
                className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-dashed border-border hover:border-primary/40 text-muted-foreground hover:text-primary transition-all h-full min-h-[160px]">
                <PlusCircle className="w-8 h-8" />
                <span className="text-xs font-bold uppercase tracking-widest">New Quiz</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
