import { useState, useRef, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Plus,
  Sparkles,
  Save,
  FileText,
  Copy,
  Check,
  UploadCloud,
  ChevronLeft,
  Trash2,
  Clock,
  PlusCircle
} from 'lucide-react';
import { api, getArtifacts, deleteArtifact, type StoredArtifact } from '@/lib/api_client';
import { cn } from '@/lib/utils';
import { NotesGenerator } from '@/components/notes/NotesGenerator';

function NoteCard({ note, onOpen, onDelete }: { note: StoredArtifact; onOpen: () => void; onDelete: () => void }) {
  const date = new Date(note.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="group p-5 rounded-xl border border-border bg-card hover:border-primary/40 transition-all shadow-none">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-muted border border-border flex items-center justify-center shrink-0">
          <FileText className="w-5 h-5 text-primary" />
        </div>
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md text-muted-foreground hover:text-destructive transition-all">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <h3 className="font-bold text-sm mb-1 capitalize group-hover:text-primary transition-colors">{note.topic}</h3>
      <div className="flex items-center gap-3 text-xs text-muted-foreground mb-5">
        <span className="flex items-center gap-1.5"><Clock className="w-3 h-3" />{date}</span>
      </div>
      <Button size="sm" className="w-full h-9 rounded-lg btn-primary font-semibold text-xs shadow-none" onClick={onOpen}>
        Open Notes
      </Button>
    </motion.div>
  );
}

import { motion } from 'motion/react';

export default function Notes({ params }: { params?: { courseId?: string } }) {
  const courseId = params?.courseId;
  const courseName = courseId?.replace(/-/g, ' ');
  const [, navigate] = useLocation();
  const [notes, setNotes] = useState<StoredArtifact[]>([]);
  const [activeNote, setActiveNote] = useState<StoredArtifact | null>(null);
  const [topic, setTopic] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const data = await getArtifacts('notes', courseId);
      setNotes(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { load(); }, [courseId]);

  if (activeNote) {
    return (
      <div className="w-full pb-10">
        <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-8">
          <button onClick={() => setActiveNote(null)} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1.5 mb-8 transition-colors font-bold uppercase tracking-widest">
            <ChevronLeft className="w-3.5 h-3.5" /> All Notes
          </button>
          <NotesGenerator rawContent={activeNote.data?.content || ""} />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full pb-10">
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-10">
          <div>
            {courseName && (
              <button onClick={() => navigate(`/@me/content/${courseId}`)} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors mb-2 group uppercase font-bold tracking-widest">
                <ChevronLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" /> {courseName}
              </button>
            )}
            <p className="overline mb-1">Study Material</p>
            <h1 className="heading-1">Notes</h1>
            <p className="text-muted-foreground text-sm mt-1">AI-powered document engine for smart study materials.</p>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card shadow-none">
            <FileText className="w-5 h-5 text-primary" />
            <div>
              <p className="text-lg font-black text-primary">{notes.length}</p>
              <p className="overline leading-none">Files</p>
            </div>
          </div>
        </div>

        {/* Generator Panel */}
        <div className="mb-10 p-6 rounded-xl border border-border bg-card shadow-none">
          <h2 className="heading-3 mb-1">Generate New Notes</h2>
          <p className="text-sm text-muted-foreground mb-5">Provide a topic and our AI will draft comprehensive study material.</p>
          <div className="flex gap-3">
            <Input
              placeholder="e.g. Fundamental Laws of Thermodynamics..."
              value={topic} onChange={e => setTopic(e.target.value)}
              className="flex-1 h-12 rounded-lg text-sm border-border bg-background"
            />
            <Button disabled={!topic.trim() || generating} className="h-12 px-6 rounded-lg font-bold btn-primary shrink-0">
              <Sparkles className="w-4 h-4 mr-2" />
              Draft Notes
            </Button>
          </div>
        </div>

        {/* Gallery */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="heading-3">My Notes</h2>
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{notes.length} total</span>
          </div>
          {notes.length === 0 ? (
            <div className="py-20 border border-dashed border-border rounded-xl text-center">
              <FileText className="w-10 h-10 text-muted-foreground/20 mx-auto mb-4" />
              <h3 className="text-lg font-bold mb-1">No notes yet</h3>
              <p className="text-sm text-muted-foreground">Generate your first draft above to begin.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {notes.map(note => (
                <NoteCard key={note.id} note={note} onOpen={() => setActiveNote(note)} onDelete={() => { deleteArtifact(note.id); load(); }} />
              ))}
              <button onClick={() => document.querySelector<HTMLInputElement>('input')?.focus()}
                className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-dashed border-border hover:border-primary/40 text-muted-foreground hover:text-primary transition-all h-full min-h-[160px]">
                <PlusCircle className="w-8 h-8" />
                <span className="text-xs font-bold uppercase tracking-widest">New Notes</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
