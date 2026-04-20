import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'motion/react';
import { api, saveArtifact, getArtifacts, deleteArtifact, type StoredArtifact } from '@/lib/api_client';
import { getUserCourses } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
  Sparkles, ChevronRight, ChevronLeft, Trash2,
  RotateCcw, CheckCircle2, XCircle, Layers,
  PlusCircle, Clock, BookOpen, Brain
} from 'lucide-react';

interface Flashcard {
  question: string;
  answer: string;
}

// ─── 3D Card Flip ──────────────────────────────────────────────────────────
function StudyCard({ card, isFlipped, onFlip }: { card: Flashcard; isFlipped: boolean; onFlip: () => void }) {
  return (
    <div className="relative w-full h-80 cursor-pointer" style={{ perspective: 1000 }} onClick={onFlip}>
      <motion.div
        className="relative w-full h-full"
        style={{ transformStyle: 'preserve-3d' }}
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Front */}
        <div className="absolute inset-0 rounded-2xl border border-border/60 bg-card/60 backdrop-blur-xl flex flex-col items-center justify-center p-8 gap-4" style={{ backfaceVisibility: 'hidden' }}>
          <span className="overline text-primary">Question</span>
          <p className="text-xl font-bold text-center leading-snug">{card.question}</p>
          <p className="text-xs text-muted-foreground mt-4 flex items-center gap-1.5">
            <RotateCcw className="w-3 h-3" /> Click to reveal
          </p>
        </div>
        {/* Back */}
        <div className="absolute inset-0 rounded-2xl border border-border bg-muted flex flex-col items-center justify-center p-8 gap-4" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
          <span className="overline text-primary">Answer</span>
          <p className="text-lg font-semibold text-center leading-relaxed">{card.answer}</p>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Study Session ────────────────────────────────────────────────────────
function StudySession({ deck, onClose }: { deck: StoredArtifact; onClose: () => void }) {
  const cards: Flashcard[] = deck.data?.cards || deck.data || [];
  const [idx, setIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [score, setScore] = useState({ easy: 0, hard: 0 });
  const [finished, setFinished] = useState(false);

  const current = cards[idx];

  const advance = (rating: 'easy' | 'hard') => {
    setScore(s => ({ ...s, [rating]: s[rating] + 1 }));
    setIsFlipped(false);
    setTimeout(() => {
      if (idx + 1 >= cards.length) setFinished(true);
      else setIdx(i => i + 1);
    }, 280);
  };

  const restart = () => { setIdx(0); setIsFlipped(false); setScore({ easy: 0, hard: 0 }); setFinished(false); };

  if (finished) {
    const pct = Math.round((score.easy / cards.length) * 100);
    return (
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center justify-center py-16 gap-8">
        <div className="w-20 h-20 rounded-full bg-primary/10 border-2 border-primary/30 flex items-center justify-center glow-sm">
          <Brain className="w-9 h-9 text-primary" />
        </div>
        <div className="text-center">
          <h2 className="heading-2 mb-1">Session Complete!</h2>
          <p className="text-muted-foreground">{cards.length} cards reviewed</p>
        </div>
        <div className="grid grid-cols-2 gap-4 w-64">
          <div className="text-center p-4 rounded-2xl border border-border/40 bg-card/30">
            <p className="text-2xl font-black text-foreground">{score.easy}</p>
            <p className="text-xs text-muted-foreground font-semibold">Easy</p>
          </div>
          <div className="text-center p-4 rounded-2xl border border-border/40 bg-card/30">
            <p className="text-2xl font-black text-muted-foreground">{score.hard}</p>
            <p className="text-xs text-muted-foreground font-semibold">Hard</p>
          </div>
        </div>
        <p className="text-3xl font-black gradient-text">{pct}% mastered</p>
        <div className="flex gap-3">
          <Button variant="outline" className="rounded-xl" onClick={restart}><RotateCcw className="w-4 h-4 mr-2" />Again</Button>
          <Button className="rounded-xl btn-primary" onClick={onClose}>Back to Decks</Button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-xl mx-auto">
      <div className="flex items-center justify-between">
        <button onClick={onClose} className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors">
          <ChevronLeft className="w-4 h-4" /> All Decks
        </button>
        <span className="overline">{deck.topic}</span>
        <span className="text-sm font-semibold text-muted-foreground">{idx + 1} / {cards.length}</span>
      </div>

      <Progress value={(idx / cards.length) * 100} className="h-1.5 rounded-full" />

      <AnimatePresence mode="wait">
        <motion.div key={idx} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
          <StudyCard card={current} isFlipped={isFlipped} onFlip={() => setIsFlipped(f => !f)} />
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {isFlipped && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex gap-3">
            <Button variant="outline" className="flex-1 h-12 rounded-xl font-bold border-border/60 text-muted-foreground hover:text-foreground" onClick={() => advance('hard')}>
              <XCircle className="w-4 h-4 mr-2" /> Hard
            </Button>
            <Button className="flex-1 h-12 rounded-xl font-bold btn-primary" onClick={() => advance('easy')}>
              <CheckCircle2 className="w-4 h-4 mr-2" /> Easy
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Deck Gallery Card ────────────────────────────────────────────────────
function DeckCard({ deck, onStudy, onDelete }: { deck: StoredArtifact; onStudy: () => void; onDelete: () => void }) {
  const count = deck.data?.cards?.length ?? deck.data?.length ?? 0;
  const date = new Date(deck.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="group p-5 rounded-xl border border-border bg-card hover:border-primary/40 transition-all shadow-none">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-muted border border-border flex items-center justify-center shrink-0">
          <Brain className="w-5 h-5 text-primary" />
        </div>
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md text-muted-foreground hover:text-destructive transition-all">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <h3 className="font-bold text-sm mb-1 capitalize group-hover:text-primary transition-colors">{deck.topic}</h3>
      <div className="flex items-center gap-3 text-xs text-muted-foreground mb-5">
        <span className="flex items-center gap-1.5"><Layers className="w-3 h-3" />{count} cards</span>
        <span className="flex items-center gap-1.5"><Clock className="w-3 h-3" />{date}</span>
      </div>
      <Button size="sm" className="w-full h-9 rounded-lg btn-primary font-semibold text-xs shadow-none" onClick={onStudy}>
        Study Now <ChevronRight className="w-3.5 h-3.5 ml-1" />
      </Button>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────
export default function Flashcards({ params }: { params?: { courseId?: string } }) {
  const courseId = params?.courseId;
  const [, navigate] = useLocation();
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(8);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decks, setDecks] = useState<StoredArtifact[]>([]);
  const [activeDeck, setActiveDeck] = useState<StoredArtifact | null>(null);
  const [courseName, setCourseName] = useState('');

  const load = useCallback(() => {
    if (courseId) setDecks(getArtifacts(courseId, 'flashcards'));
  }, [courseId]);

  useEffect(() => {
    load();
    if (courseId) getUserCourses().then(cs => setCourseName(cs.find(c => c.id === courseId)?.name || ''));
  }, [courseId, load]);

  const generate = async () => {
    if (!topic.trim() || !courseId) return;
    setGenerating(true); setError(null);
    try {
      const data = await api.generateFlashcards(topic.trim(), count);
      const artifact = saveArtifact(courseId, 'flashcards', topic.trim(), data);
      setDecks(getArtifacts(courseId, 'flashcards'));
      setTopic(''); setActiveDeck(artifact);
    } catch (e: any) { setError(e.message || 'Generation failed. Is the AI backend running?'); }
    finally { setGenerating(false); }
  };

  if (activeDeck) return (
    <div className="w-full pb-10">
      <div className="max-w-2xl mx-auto px-6 py-10">
        <StudySession deck={activeDeck} onClose={() => setActiveDeck(null)} />
      </div>
    </div>
  );

  return (
    <div className="w-full pb-10">
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-10">
          <div>
            {courseName && (
              <button onClick={() => navigate(`/@me/content/${courseId}`)} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors mb-2 group">
                <ChevronLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" /> {courseName}
              </button>
            )}
            <p className="overline mb-1">Study Tool</p>
            <h1 className="heading-1">Flashcards</h1>
            <p className="text-muted-foreground text-sm mt-1">Study with AI-generated flashcard decks and spaced-repetition scoring.</p>          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card">
            <Brain className="w-5 h-5 text-primary" />
            <div>
              <p className="text-lg font-black text-primary">{decks.length}</p>
              <p className="overline leading-none">Decks</p>
            </div>
          </div>
        </div>

        {/* Generator Panel */}
        <div className="mb-10 p-6 rounded-xl border border-border bg-card shadow-none">
          <h2 className="heading-3 mb-1">Generate New Deck</h2>
          <p className="text-sm text-muted-foreground mb-5">Enter any topic to generate a full question/answer deck.</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              placeholder="e.g. Quantum Entanglement..."
              value={topic} onChange={e => setTopic(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && generate()}
              className="flex-1 h-12 rounded-lg text-sm border-border bg-background"
            />
            {/* Card count */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-muted border border-border shrink-0">
              {[5, 8, 12, 15].map(n => (
                <button key={n} onClick={() => setCount(n)} className={cn(
                  "h-10 w-10 rounded-md text-xs font-bold transition-all",
                  count === n ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}>{n}</button>
              ))}
            </div>
            <Button onClick={generate} disabled={generating || !topic.trim()} className="h-12 px-6 rounded-lg font-bold btn-primary shrink-0">
              {generating
                ? <span className="flex items-center gap-2"><div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />Generating...</span>
                : <span className="flex items-center gap-2"><Sparkles className="w-4 h-4" />Generate</span>}
            </Button>
          </div>
          {error && <div className="mt-4 p-4 rounded-lg bg-destructive/10 border border-destructive/20"><p className="text-sm text-destructive font-semibold">{error}</p></div>}
        </div>

        {/* Gallery */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="heading-3">Saved Decks</h2>
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{decks.length} total</span>
          </div>
          {decks.length === 0 ? (
            <div className="py-20 border border-dashed border-border rounded-xl text-center">
              <BookOpen className="w-10 h-10 text-muted-foreground/20 mx-auto mb-4" />
              <h3 className="text-lg font-bold mb-1">No decks yet</h3>
              <p className="text-sm text-muted-foreground">Generate your first deck above to start studying.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {decks.map(deck => (
                <DeckCard key={deck.id} deck={deck}
                  onStudy={() => setActiveDeck(deck)}
                  onDelete={() => { deleteArtifact(deck.id); load(); if (activeDeck?.id === deck.id) setActiveDeck(null); }}
                />
              ))}
              <button onClick={() => document.querySelector<HTMLInputElement>('input')?.focus()}
                className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-dashed border-border hover:border-primary/40 text-muted-foreground hover:text-primary transition-all h-full min-h-[160px]">
                <PlusCircle className="w-8 h-8" />
                <span className="text-xs font-bold uppercase tracking-widest">New Deck</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
