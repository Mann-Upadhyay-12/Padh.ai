import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Bot, Sparkles, BookOpen, BrainCircuit, Maximize, Minus, AlignLeft, Copy, Check, Download } from "lucide-react";
import { api } from "@/lib/api_client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Mermaid mindmap renderer: renders mermaid code blocks as SVG diagrams
function MermaidBlock({ code }: { code: string }) {
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({ startOnLoad: false, theme: "dark", securityLevel: "loose" });
        const id = `mermaid-${Math.random().toString(36).slice(2)}`;
        const { svg: rendered } = await mermaid.render(id, code);
        if (!cancelled) setSvg(rendered);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Diagram render error");
      }
    })();
    return () => { cancelled = true; };
  }, [code]);

  if (error) return (
    <div className="my-4 p-3 border border-destructive/40 bg-destructive/10 rounded text-sm text-destructive">
      ⚠ Mermaid error: {error}
      <pre className="mt-2 text-xs opacity-70 whitespace-pre-wrap">{code}</pre>
    </div>
  );

  if (!svg) return (
    <div className="my-4 p-4 border border-border rounded flex items-center gap-2 text-muted-foreground text-sm">
      <BrainCircuit className="w-4 h-4 animate-pulse" /> Rendering mindmap...
    </div>
  );

  return (
    <div
      className="my-4 p-4 bg-muted/20 border border-border rounded overflow-x-auto"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

// Custom markdown renderer with Mermaid support
function MarkdownRenderer({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        // Render mermaid/mermaidjs code fences as diagrams
        code({ node, className, children, ...props }: any) {
          const lang = className?.replace("language-", "") ?? "";
          const raw = String(children).replace(/\n$/, "");
          if (lang === "mermaid" || lang === "mermaidjs") {
            return <MermaidBlock code={raw} />;
          }
          // FlashCard blocks: render nicely
          if (lang === "flashcard" || lang === "FlashCard") {
            const cards = raw.split(/\n---+\n/).map(c => c.trim()).filter(Boolean);
            return (
              <div className="my-4 space-y-3">
                {cards.map((card, i) => {
                  const [front, ...rest] = card.split("\n");
                  return (
                    <div key={i} className="border border-border rounded p-4 bg-muted/20">
                      <div className="font-semibold text-foreground mb-1">{front}</div>
                      <div className="text-muted-foreground text-sm">{rest.join("\n")}</div>
                    </div>
                  );
                })}
              </div>
            );
          }
          // inline or plain code
          const isBlock = raw.includes("\n");
          if (isBlock) {
            return (
              <pre className="my-3 p-3 bg-muted rounded text-xs overflow-x-auto">
                <code {...props} className={className}>{children}</code>
              </pre>
            );
          }
          return <code className="px-1 py-0.5 bg-muted rounded text-xs font-mono" {...props}>{children}</code>;
        },
        h1: ({ children }) => <h1 className="text-2xl font-bold mb-3 mt-6 first:mt-0">{children}</h1>,
        h2: ({ children }) => <h2 className="text-xl font-bold mb-2 mt-5">{children}</h2>,
        h3: ({ children }) => <h3 className="text-lg font-bold mb-2 mt-4">{children}</h3>,
        p: ({ children }) => <p className="mb-3 leading-relaxed text-muted-foreground">{children}</p>,
        ul: ({ children }) => <ul className="list-disc pl-5 mb-3 space-y-1 text-muted-foreground">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal pl-5 mb-3 space-y-1 text-muted-foreground">{children}</ol>,
        li: ({ children }) => <li className="text-sm leading-relaxed">{children}</li>,
        blockquote: ({ children }) => (
          <blockquote className="border-l-4 border-primary/20 pl-4 my-3 text-muted-foreground italic">{children}</blockquote>
        ),
        table: ({ children }) => (
          <div className="overflow-x-auto my-4">
            <table className="text-sm border-collapse w-full">{children}</table>
          </div>
        ),
        th: ({ children }) => <th className="border border-border px-3 py-2 bg-muted font-bold text-left">{children}</th>,
        td: ({ children }) => <td className="border border-border px-3 py-2 text-muted-foreground">{children}</td>,
        strong: ({ children }) => <strong className="font-bold text-foreground">{children}</strong>,
        hr: () => <div className="h-px bg-transparent my-8" />,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

export function NotesGenerator({ rawContent }: { rawContent: string }) {
  const [detail, setDetail] = useState("a");
  const [tone, setTone] = useState("f");
  const [flags, setFlags] = useState({ i: false, c: false, F: false });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedNotes, setGeneratedNotes] = useState("");
  const [topic, setTopic] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError("");
    try {
      let flagStr = "";
      if (flags.i) flagStr += "i";
      if (flags.c) flagStr += "c";
      if (flags.F) flagStr += "F";

      const prefs = { detail_level: detail, tone, flags: flagStr };
      const response = await api.generateNotes(rawContent, prefs, topic);
      let content = response.markdown_content;
      // Safety check: if LLM returned raw JSON string despite our efforts
      if (content && content.trim().startsWith("{")) {
        try {
          const parsed = JSON.parse(content);
          if (parsed.markdown_content) content = parsed.markdown_content;
        } catch(e) {}
      }
      setGeneratedNotes(content);
    } catch (err: any) {
      console.error("Note Generation Error", err);
      setError("Failed to generate notes. Make sure the backend and Ollama are running.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedNotes);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([generatedNotes], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "notes.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleFlag = (flag: keyof typeof flags) => {
    setFlags(prev => ({ ...prev, [flag]: !prev[flag] }));
  };

  return (
    <div className="w-full p-6 bg-card border border-border text-foreground overflow-hidden rounded-xl">
      <div className="relative z-10 flex flex-col gap-6">

        {/* Left: Config */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2 border border-border bg-muted rounded-lg">
              <Bot className="w-5 h-5 text-foreground" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">AI Note Generator</h2>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Configure your learning format</p>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            {/* Detail Level */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Detail Level</label>
              <div className="flex gap-1.5 p-1 bg-muted rounded-lg border border-border">
                {[
                  { id: "m", icon: Minus, label: "Brief" },
                  { id: "a", icon: AlignLeft, label: "Normal" },
                  { id: "b", icon: Maximize, label: "Deep" },
                ].map(opt => (
                  <button
                    key={opt.id}
                    onClick={() => setDetail(opt.id)}
                    className={`flex items-center gap-1.5 px-3 h-8 transition-colors rounded-md text-xs font-bold ${detail === opt.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    <opt.icon className="w-3.5 h-3.5" />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tone */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Tone</label>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-muted border border-border">
                {[{ id: "f", label: "Formal" }, { id: "n", label: "Casual" }].map(t => (
                  <button
                    key={t.id}
                    onClick={() => setTone(t.id)}
                    className={`h-8 px-3 rounded-md text-xs font-bold transition-all ${tone === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Feature Flags */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Extras</label>
              <div className="flex gap-1.5 p-1 bg-muted rounded-lg border border-border">
                {[
                  { id: "i" as const, label: "Diagrams", icon: Sparkles },
                  { id: "c" as const, label: "Flashcards", icon: BookOpen },
                  { id: "F" as const, label: "Mind Map", icon: BrainCircuit },
                ].map(flag => (
                  <button
                    key={flag.id}
                    onClick={() => toggleFlag(flag.id)}
                    className={`flex items-center gap-1.5 px-3 h-8 transition-colors rounded-md text-xs font-bold ${flags[flag.id] ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    <flag.icon className="w-3.5 h-3.5 shrink-0" />
                    {flag.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Generate Button Area with Topic Input */}
            <div className="flex-1 min-w-[300px] flex gap-3 items-end">
              <div className="flex-1 space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-70">Focus Area (Optional)</label>
                <input 
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. key mathematical derivations..."
                  className="w-full bg-background border border-border px-3 h-10 text-xs rounded-lg focus:outline-none focus:ring-1 focus:ring-primary transition-all font-medium"
                />
              </div>
              <button
                onClick={handleGenerate}
                disabled={isGenerating || (!rawContent?.trim() && !topic.trim())}
                className="h-10 px-6 font-bold btn-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all rounded-lg text-xs whitespace-nowrap flex items-center justify-center shrink-0"
              >
                {isGenerating ? "Processing..." : "Generate AI Notes"}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Output */}
        <div className="flex-1 flex flex-col">
          {/* Toolbar when notes exist */}
          {generatedNotes && (
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Preview</span>
              <div className="flex gap-2">
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3 h-8 border border-border rounded-md text-[10px] font-black uppercase tracking-widest hover:bg-muted transition-all"
                >
                  {copied ? <Check className="w-3 h-3 text-primary" /> : <Copy className="w-3 h-3" />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-1.5 px-3 h-8 border border-border rounded-md text-[10px] font-black uppercase tracking-widest hover:bg-muted transition-all"
                >
                  <Download className="w-3 h-3" />
                  .md
                </button>
              </div>
            </div>
          )}

          <div className="bg-background border border-border p-6 min-h-[500px] max-h-[calc(100vh-22rem)] rounded-xl overflow-y-auto shadow-inner shadow-black/5">
            <AnimatePresence mode="wait">
              {!generatedNotes && !isGenerating && !error && (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="h-full flex flex-col items-center justify-center text-muted-foreground"
                >
                  <BookOpen className="w-12 h-12 mb-4 opacity-30 stroke-1" />
                  <p className="text-sm">Configure your preferences and click Generate.</p>
                  {flags.F && (
                    <p className="text-xs mt-2 text-primary/70">🧠 Mind Map mode enabled — Mermaid diagrams will render below</p>
                  )}
                </motion.div>
              )}

              {error && !isGenerating && (
                <motion.div
                  key="error"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="p-4 border border-destructive/40 bg-destructive/10 rounded text-destructive text-sm"
                >
                  ⚠ {error}
                </motion.div>
              )}

              {isGenerating && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="h-full flex flex-col items-center justify-center space-y-4"
                >
                  <div className="flex gap-2">
                    {[0, 1, 2].map(i => (
                      <motion.div
                        key={i}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2 }}
                        className="w-2 h-2 bg-foreground rounded-full"
                      />
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {flags.F ? "Generating notes & mind map..." : "Synthesising notes..."}
                  </p>
                </motion.div>
              )}

              {generatedNotes && !isGenerating && (
                <motion.div
                  key="content"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="text-sm"
                >
                  <MarkdownRenderer content={generatedNotes} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
