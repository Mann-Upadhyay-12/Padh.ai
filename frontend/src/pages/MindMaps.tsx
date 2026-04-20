import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "motion/react";
import { api, saveArtifact, getArtifacts, deleteArtifact, type StoredArtifact } from "@/lib/api_client";
import { getUserCourses } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Sparkles, ChevronLeft, Trash2, Network, ZoomIn, ZoomOut, PlusCircle, Clock, X, Info, MousePointer } from "lucide-react";

interface MindNode {
  id: string;
  text: string;
  x: number;
  y: number;
  parentId: string | null;
  description?: string;
}

const getBezierPath = (x1: number, y1: number, x2: number, y2: number) => {
  const dx = Math.abs(x2 - x1) * 0.5;
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
};

// ─── Canvas View ──────────────────────────────────────────────────────────
function MapCanvas({ map, onClose }: { map: StoredArtifact; onClose: () => void }) {
  const rawNodes: MindNode[] = Array.isArray(map.data) ? map.data : (map.data?.nodes ?? []);

  const positioned: MindNode[] = rawNodes.map((n, i) => ({
    ...n,
    x: n.x ?? 380 + Math.cos((i / rawNodes.length) * 2 * Math.PI) * 240,
    y: n.y ?? 280 + Math.sin((i / rawNodes.length) * 2 * Math.PI) * 160,
  }));

  const [nodes, setNodes] = useState<MindNode[]>(positioned);
  const [selected, setSelected] = useState<MindNode | null>(null);
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const edges = nodes.filter(n => n.parentId).map(n => ({
    from: nodes.find(p => p.id === n.parentId),
    to: n,
  })).filter(e => e.from && e.to) as { from: MindNode; to: MindNode }[];

  return (
    <div className="flex h-[calc(100vh-9rem)] gap-4">
      <div className="flex-1 relative overflow-hidden rounded-2xl border border-border/40 bg-card/20">
        {/* Toolbar */}
        <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
          <button onClick={onClose} className="flex items-center gap-1.5 h-8 px-3 rounded-xl bg-card/90 border border-border/60 text-xs font-semibold text-muted-foreground hover:text-foreground transition-all backdrop-blur-sm">
            <ChevronLeft className="w-3.5 h-3.5" /> All Maps
          </button>
          <span className="h-8 px-3 rounded-xl bg-card/90 border border-border/60 text-xs font-semibold flex items-center backdrop-blur-sm capitalize">{map.topic}</span>
        </div>
        <div className="absolute top-4 right-4 z-10 flex items-center gap-1.5">
          <button onClick={() => setZoom(z => Math.min(z + 0.2, 3))} className="w-8 h-8 rounded-xl bg-card/90 border border-border/60 flex items-center justify-center text-muted-foreground hover:text-foreground transition-all backdrop-blur-sm"><ZoomIn className="w-3.5 h-3.5" /></button>
          <button onClick={() => setZoom(z => Math.max(z - 0.2, 0.3))} className="w-8 h-8 rounded-xl bg-card/90 border border-border/60 flex items-center justify-center text-muted-foreground hover:text-foreground transition-all backdrop-blur-sm"><ZoomOut className="w-3.5 h-3.5" /></button>
          <span className="h-8 px-2 rounded-xl bg-card/90 border border-border/60 text-xs font-mono font-bold flex items-center text-muted-foreground backdrop-blur-sm">{Math.round(zoom * 100)}%</span>
        </div>

        <svg className="w-full h-full"
          onMouseMove={e => {
            if (!dragging) return;
            const dx = (e.clientX - dragStart.x) / zoom;
            const dy = (e.clientY - dragStart.y) / zoom;
            setNodes(ns => ns.map(n => n.id === dragging ? { ...n, x: n.x + dx, y: n.y + dy } : n));
            setDragStart({ x: e.clientX, y: e.clientY });
          }}
          onMouseUp={() => setDragging(null)}
          onMouseLeave={() => setDragging(null)}
          onClick={() => setSelected(null)}
        >
          <g transform={`scale(${zoom})`}>
            {/* Edges */}
            {edges.map((e, i) => (
              <path key={i} d={getBezierPath(e.from.x + 70, e.from.y + 18, e.to.x, e.to.y + 18)}
                fill="none" stroke="hsl(var(--border))" strokeWidth={1.5} opacity={0.7} />
            ))}
            {/* Nodes */}
            {nodes.map(node => {
              const isSelected = selected?.id === node.id;
              return (
                <g key={node.id} transform={`translate(${node.x},${node.y})`}
                  onMouseDown={e => { e.stopPropagation(); setDragging(node.id); setDragStart({ x: e.clientX, y: e.clientY }); }}
                  onClick={e => { e.stopPropagation(); setSelected(node); }}
                  style={{ cursor: 'grab' }}
                >
                  <rect width={140} height={36} rx={10} ry={10}
                    fill={isSelected ? "hsl(var(--primary))" : "hsl(var(--primary) / 0.1)"}
                    stroke="hsl(var(--primary))"
                    strokeWidth={isSelected ? 2 : 1}
                  />
                  <text x={70} y={22} textAnchor="middle" fontSize={11} fontWeight="bold"
                    fill={isSelected ? "hsl(var(--primary-foreground))" : "hsl(var(--primary))"}
                    style={{ pointerEvents: 'none', userSelect: 'none' }}
                  >
                    {node.text.length > 18 ? node.text.slice(0, 18) + '…' : node.text}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        <div className="absolute bottom-4 left-4 flex items-center gap-1.5 text-[10px] text-muted-foreground/50">
          <MousePointer className="w-3 h-3" /> Drag nodes • Click to inspect
        </div>
      </div>

      {/* Detail Panel */}
      <AnimatePresence>
        {selected && (
          <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}
            className="w-64 p-5 rounded-2xl border border-border/40 bg-card/40 backdrop-blur-xl flex flex-col gap-4 shrink-0">
            <div className="flex items-start justify-between">
              <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                <Info className="w-4 h-4 text-primary" />
              </div>
              <button onClick={() => setSelected(null)} className="text-muted-foreground hover:text-foreground transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <h3 className="font-bold mb-2">{selected.text}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {selected.description || "No additional description available for this concept."}
              </p>
            </div>
            <div>
              <p className="overline mb-2">Connections</p>
              <div className="space-y-1">
                {nodes.filter(n => n.parentId === selected.id || selected.parentId === n.id).map(n => (
                  <button key={n.id} onClick={() => setSelected(n)}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-primary hover:bg-primary/8 transition-colors">
                    → {n.text}
                  </button>
                ))}
                {nodes.filter(n => n.parentId === selected.id || selected.parentId === n.id).length === 0 && (
                  <p className="text-xs text-muted-foreground/50 italic">No direct connections.</p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Map Gallery Card ────────────────────────────────────────────────────
function MapCard({ map, onOpen, onDelete }: { map: StoredArtifact; onOpen: () => void; onDelete: () => void }) {
  const count = Array.isArray(map.data) ? map.data.length : (map.data?.nodes?.length ?? 0);
  const date = new Date(map.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="group p-5 rounded-xl border border-border bg-card hover:border-primary/40 transition-all shadow-none">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-muted border border-border flex items-center justify-center shrink-0">
          <Network className="w-5 h-5 text-primary" />
        </div>
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md text-muted-foreground hover:text-destructive transition-all">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <h3 className="font-bold text-sm mb-1 capitalize group-hover:text-primary transition-colors">{map.topic}</h3>
      <div className="flex items-center gap-3 text-xs text-muted-foreground mb-5">
        <span className="flex items-center gap-1.5"><Network className="w-3 h-3" />{count} nodes</span>
        <span className="flex items-center gap-1.5"><Clock className="w-3 h-3" />{date}</span>
      </div>
      <Button size="sm" className="w-full h-9 rounded-lg btn-primary font-semibold text-xs shadow-none" onClick={onOpen}>
        Open Map
      </Button>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────
export default function MindMaps({ params }: { params?: { courseId?: string } }) {
  const courseId = params?.courseId;
  const [, navigate] = useLocation();
  const [topic, setTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [maps, setMaps] = useState<StoredArtifact[]>([]);
  const [activeMap, setActiveMap] = useState<StoredArtifact | null>(null);
  const [courseName, setCourseName] = useState('');

  const load = useCallback(() => {
    if (courseId) setMaps(getArtifacts(courseId, 'mindmap'));
  }, [courseId]);

  useEffect(() => {
    load();
    if (courseId) getUserCourses().then(cs => setCourseName(cs.find(c => c.id === courseId)?.name || ''));
  }, [courseId, load]);

  const generate = async () => {
    if (!topic.trim() || !courseId) return;
    setGenerating(true); setError(null);
    try {
      const data = await api.generateMindMap(topic.trim());
      const artifact = saveArtifact(courseId, 'mindmap', topic.trim(), data);
      setMaps(getArtifacts(courseId, 'mindmap'));
      setTopic(''); setActiveMap(artifact);
    } catch (e: any) { setError(e.message || 'Generation failed. Is the AI backend running?'); }
    finally { setGenerating(false); }
  };

  if (activeMap) return (
    <div className="w-full h-[calc(100vh-3.5rem)] overflow-hidden p-6 relative">
      <MapCanvas map={activeMap} onClose={() => setActiveMap(null)} />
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
            <p className="overline mb-1">Visualization</p>
            <h1 className="heading-1">Mind Maps</h1>
            <p className="text-muted-foreground text-sm mt-1">Interactive concept maps for better visual understanding.</p>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card shadow-none">
            <Network className="w-5 h-5 text-primary" />
            <div>
              <p className="text-lg font-black text-primary">{maps.length}</p>
              <p className="overline leading-none">Maps</p>
            </div>
          </div>
        </div>

        {/* Generator Panel */}
        <div className="mb-10 p-6 rounded-xl border border-border bg-card shadow-none">
          <h2 className="heading-3 mb-1">Generate New Map</h2>
          <p className="text-sm text-muted-foreground mb-5">Enter a topic and the AI will generate an interactive concept graph.</p>
          <div className="flex gap-3">
            <Input
              placeholder="e.g. Machine Learning..."
              value={topic} onChange={e => setTopic(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && generate()}
              className="flex-1 h-12 rounded-lg text-sm border-border bg-background"
            />
            <Button onClick={generate} disabled={generating || !topic.trim()} className="h-12 px-6 rounded-lg font-bold btn-primary shrink-0">
              {generating
                ? <span className="flex items-center gap-2"><div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />Mapping...</span>
                : <span className="flex items-center gap-2"><Network className="w-4 h-4" />Generate Map</span>}
            </Button>
          </div>
          {error && <div className="mt-4 p-4 rounded-lg bg-destructive/10 border border-destructive/20"><p className="text-sm text-destructive font-semibold">{error}</p></div>}
        </div>

        {/* Gallery */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="heading-3">Saved Maps</h2>
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{maps.length} total</span>
          </div>
          {maps.length === 0 ? (
            <div className="py-20 border border-dashed border-border rounded-xl text-center">
              <Network className="w-10 h-10 text-muted-foreground/20 mx-auto mb-4" />
              <h3 className="text-lg font-bold mb-1">No maps yet</h3>
              <p className="text-sm text-muted-foreground">Generate your first concept map above.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {maps.map(map => (
                <MapCard key={map.id} map={map} onOpen={() => setActiveMap(map)} onDelete={() => { deleteArtifact(map.id); load(); }} />
              ))}
              <button onClick={() => document.querySelector<HTMLInputElement>('input')?.focus()}
                className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl border border-dashed border-border hover:border-primary/40 text-muted-foreground hover:text-primary transition-all h-full min-h-[160px]">
                <PlusCircle className="w-8 h-8" />
                <span className="text-xs font-bold uppercase tracking-widest">New Map</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}