import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Upload, 
  X, 
  BookOpen, 
  FileText, 
  PenTool, 
  ClipboardCheck, 
  Sparkles,
  ChevronRight,
  Plus,
  Video,
  File as FileIcon,
  Bell
} from "lucide-react";
import { api } from "@/lib/api_client";
import { TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import ChatInterface from "@/components/layout/ChatInterface";
import { getTopicData, type Topic, type Course } from "@/lib/data";
import { useAuth } from "@/hooks/use-auth";
import axios from "axios";

interface PDFViewerProps {
  pdfUrl: string | null;
  onSectionVisible?: (sectionId: string) => void;
  onScrollSpeedAlert?: (sectionName: string, speed: number, sectionId?: string) => void;
  sections?: any[];
  authToken?: string | null;
}

const PDFViewer = ({ pdfUrl, onSectionVisible, onScrollSpeedAlert, sections, authToken }: PDFViewerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Track scroll speed
  const lastScrollPos = useRef(0);
  const lastScrollTime = useRef(Date.now());
  const activeSectionRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pdfUrl) {
      setLoading(false);
      return;
    };

    const loadPDF = async () => {
      setLoading(true);
      setError("");

      try {
        const pdfjsLib = (window as any).pdfjsLib;
        if (!pdfjsLib) {
          setTimeout(loadPDF, 500);
          return;
        }
        
        pdfjsLib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

        const loadingOptions: any = { url: pdfUrl };
        if (authToken) {
          loadingOptions.httpHeaders = {
            'Authorization': `Bearer ${authToken}`
          };
        }

        const loadingTask = pdfjsLib.getDocument(loadingOptions);
        const pdf = await loadingTask.promise;

        setLoading(false);

        if (containerRef.current) {
          containerRef.current.innerHTML = '';
          for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            const page = await pdf.getPage(pageNum);
            const scale = 1.5;
            const viewport = page.getViewport({ scale });
            
            const pageWrapper = document.createElement('div');
            pageWrapper.className = 'relative shadow-md rounded-md bg-white my-4 mx-auto overflow-hidden pdf-page shrink-0';
            pageWrapper.style.width = `${viewport.width}px`;
            pageWrapper.style.height = `${viewport.height}px`;
            pageWrapper.setAttribute('data-page', pageNum.toString());

            // Canvas for rendering
            const canvas = document.createElement('canvas');
            canvas.height = viewport.height;
            canvas.width = viewport.width;
            canvas.className = 'absolute top-0 left-0 z-0';
            pageWrapper.appendChild(canvas);

            // Text layer for selection
            const textLayer = document.createElement('div');
            textLayer.className = 'absolute top-0 left-0 z-10 textLayer';
            textLayer.style.width = `${viewport.width}px`;
            textLayer.style.height = `${viewport.height}px`;
            pageWrapper.appendChild(textLayer);

            const context = canvas.getContext('2d')!;
            await page.render({ canvasContext: context, viewport: viewport }).promise;
            
            // Render text layer
            const textContent = await page.getTextContent();
            pdfjsLib.renderTextLayer({
              textContentSource: textContent,
              container: textLayer,
              viewport: viewport,
              textDivs: []
            });

            containerRef.current.appendChild(pageWrapper);
          }
        }
      } catch (err) {
        console.error("Error loading PDF:", err);
        setError(err instanceof Error ? err.message : "Failed to load PDF");
        setLoading(false);
      }
    };

    loadPDF();
  }, [pdfUrl]);

  // Handle scroll to detect active section and speed
  const lastAlertTime = useRef(0);

  const handleScroll = useCallback(() => {
    if (!containerRef.current || !sections || sections.length === 0) return;

    const container = containerRef.current;
    const currentScrollPos = container.scrollTop;
    const currentTime = Date.now();
    
    const scrollDelta = Math.abs(currentScrollPos - lastScrollPos.current);
    const timeDelta = currentTime - lastScrollTime.current;
    
    // Pixels per second
    const speed = timeDelta > 0 ? (scrollDelta / timeDelta) * 1000 : 0;
    
    lastScrollPos.current = currentScrollPos;
    lastScrollTime.current = currentTime;

    const scrollPosition = currentScrollPos + 100; // Offset
    const scrollPercentage = scrollPosition / container.scrollHeight;

    // Weighted mapping: calculate boundaries based on text length
    let totalChars = 0;
    const sectionMetadata = sections.map(s => {
        const charCount = (s.content_text || "").length + (s.section_title || "").length + 100; // Add constant for overhead
        totalChars += charCount;
        return { id: s.section_id, charCount };
    });

    let currentSection = sections[0];
    let cumulativeChars = 0;
    for (let i = 0; i < sectionMetadata.length; i++) {
        const startPercent = cumulativeChars / totalChars;
        cumulativeChars += sectionMetadata[i].charCount;
        const endPercent = cumulativeChars / totalChars;

        if (scrollPercentage >= startPercent && scrollPercentage <= endPercent) {
            currentSection = sections[i];
            break;
        }
    }
    
    if (currentSection) {
        if (activeSectionRef.current !== currentSection.section_id) {
            // Check if we just zoomed past the PREVIOUS section
            // Threshold: 5000px/s is extremely fast (approx 5 pages per second)
            if (activeSectionRef.current && speed > 5000 && (currentTime - lastAlertTime.current) > 10000) { 
                const prevSection = sections.find(s => s.section_id === activeSectionRef.current);
                let sectionName = prevSection?.section_title || "";
                
                // Filter out noisy section names (OCR artifacts, headers, etc.)
                const isNoisy = (name: string) => {
                    const trimmed = name.trim();
                    if (!trimmed || trimmed.length < 5) return true; // Too short
                    if (/^\d+$/.test(trimmed)) return true; // Just numbers
                    
                    // Filter out things that look like sentences rather than headings
                    if ((trimmed.endsWith(".") || trimmed.endsWith("\"") || trimmed.endsWith("\u201d")) && trimmed.split(" ").length > 8) {
                        return true; 
                    }

                    // Common noise patterns in academic papers/books
                    const noisePatterns = [
                        /^page \d+/i,
                        /^chapter \d+$/i,
                        /^\d+ chapter/i,
                        /true false/i,
                        /false true/i,
                        /stone true/i,
                        /\b(TRUE|FALSE)\b.*\b(TRUE|FALSE)\b/i, // Sequences of booleans
                        /all rights reserved/i,
                        /downloaded from/i,
                        /http/i,
                        /^[A-Z\s]{1,10}$/, // Very short all-caps noise
                        /^\d+$/            // Only numbers
                    ];
                    
                    if (noisePatterns.some(p => p.test(trimmed))) return true;

                    if (trimmed.includes("CHAPTER") && trimmed.length < 30 && !/[a-z]/.test(trimmed)) return true; // Short all-caps chapter headers
                    
                    // Filter out lines with too many parentheses (likely diagrams/formulas)
                    const parenCount = (trimmed.match(/[\(\)\[\]\{\}]/g) || []).length;
                    if (parenCount > 6) return true;

                    if (/[^\w\s\-\(\)\/\:\.,]/.test(trimmed) && trimmed.length < 15) return true; // Weird characters
                    
                    return false;
                };

                if (!isNoisy(sectionName)) {
                    // Ratio: 400/1200 = 0.33 words/px
                    const wordsPerSecond = Math.round(speed * 0.33);
                    
                    // Report speed in a more relatable way if it's extreme
                    const displaySpeed = wordsPerSecond > 1000 ? `${Math.round(wordsPerSecond/100)*100}+` : wordsPerSecond;
                    
                    onScrollSpeedAlert?.(sectionName, displaySpeed as any, currentSection.section_id);
                    lastAlertTime.current = currentTime;
                }
            }
            
            activeSectionRef.current = currentSection.section_id;
            onSectionVisible?.(currentSection.section_id);
        }
    }
  }, [sections, onSectionVisible, onScrollSpeedAlert]);
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-muted/10">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading PDF...</p>
        </div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-destructive/10 p-4">
        <div className="text-center">
          <p className="text-destructive-foreground font-semibold mb-2">Error loading PDF</p>
          <p className="text-sm text-destructive-foreground/80">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-auto bg-muted/20 p-8 flex flex-col items-center space-y-4"
    />
  );
};

const VideoViewer = ({ videoUrl, authToken }: { videoUrl: string | null, authToken?: string | null }) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!videoUrl) return;

    const fetchVideo = async () => {
      setLoading(true);
      try {
        const response = await fetch(videoUrl, {
          headers: authToken ? { 'Authorization': `Bearer ${authToken}` } : {}
        });
        if (!response.ok) throw new Error("Failed to fetch video");
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        setBlobUrl(url);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error loading video");
      } finally {
        setLoading(false);
      }
    };

    fetchVideo();

    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [videoUrl, authToken]);

  if (loading) return (
    <div className="flex-1 flex items-center justify-center bg-black/5">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (error) return (
    <div className="flex-1 flex items-center justify-center bg-destructive/10 text-destructive p-4 text-center">
      {error}
    </div>
  );

  return (
    <div className="flex-1 flex items-center justify-center bg-black p-4">
      <video 
        src={blobUrl || ""} 
        controls 
        className="max-w-full max-h-full rounded-lg shadow-2xl"
        autoPlay
      />
    </div>
  );
};

const QuizView = ({ questions: initialQuestions, onBack }: { questions?: any[], onBack: () => void }) => {
    const [step, setStep] = useState(0);
    const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
    const [showFeedback, setShowFeedback] = useState(false);
    
    const defaultQuestions = [
        { q: "What is the primary law governing heat transfer?", options: ["Newton's First Law", "Zeroth Law", "Second Law of Thermo", "Ohm's Law"], correct: 2 },
        { q: "Which material has the highest thermal conductivity?", options: ["Wood", "Copper", "Air", "Plastic"], correct: 1 }
    ];

    const questions = initialQuestions || defaultQuestions;
    const currentQ = questions[step];

    const handleAnswer = (idx: number) => {
        setSelectedOpt(idx);
        setShowFeedback(true);
    };

    const handleNext = () => {
        if (step < questions.length - 1) {
            setStep(s => s + 1);
            setSelectedOpt(null);
            setShowFeedback(false);
        } else {
            onBack();
        }
    };

    return (
        <div className="flex-1 flex flex-col bg-background p-8">
            <div className="flex items-center gap-4 mb-8">
                <Button variant="ghost" size="icon" onClick={onBack}><X className="w-4 h-4" /></Button>
                <div>
                    <h2 className="text-2xl font-bold">Module Quiz</h2>
                    <p className="text-muted-foreground">Question {step + 1} of {questions.length}</p>
                </div>
            </div>
            
            <div className="max-w-2xl mx-auto w-full space-y-8">
                <div className="text-xl font-medium">{currentQ.q || currentQ.question}</div>
                <div className="grid gap-4">
                    {(currentQ.options || []).map((opt: string, i: number) => (
                        <Button 
                            key={i} 
                            variant={selectedOpt === i ? (i === currentQ.correct ? "default" : "destructive") : "outline"}
                            className="justify-start h-14 px-6 text-lg transition-all" 
                            onClick={() => !showFeedback && handleAnswer(i)}
                            disabled={showFeedback && selectedOpt !== i}
                        >
                            {opt}
                        </Button>
                    ))}
                </div>

                {showFeedback && (
                    <div className="pt-6 flex flex-col items-center gap-4">
                        <p className={selectedOpt === currentQ.correct ? "text-green-500 font-bold" : "text-destructive font-bold"}>
                            {selectedOpt === currentQ.correct ? "✓ Correct!" : "✗ Incorrect. The right answer was " + currentQ.options[currentQ.correct]}
                        </p>
                        <Button onClick={handleNext} className="w-full">
                            {step < questions.length - 1 ? "Next Question" : "Finish Quiz"}
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default function FocusMode({ params }: { params?: { courseId: string, stepId: string } }) {
  const [activeView, setActiveActiveView] = useState<'focus' | 'books' | 'notes' | 'tests' | 'quiz'>('books');
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [activeResourceType, setActiveResourceType] = useState<'pdf' | 'video' | 'text'>('pdf');
  const [topic, setTopic] = useState<Topic | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [test, setTest] = useState<any>(null);
  const [aiAlertMessage, setAiAlertMessage] = useState<string>("");
  const { user, authorizedFetch } = useAuth();
  
  // Prevent parent scrolling in focus mode
  useEffect(() => {
    const main = document.querySelector('main');
    if (main) {
      const originalOverflow = main.style.overflow;
      main.style.overflow = 'hidden';
      return () => {
        main.style.overflow = originalOverflow;
      };
    }
  }, []);

  // Get query from URL
  const searchParams = new URLSearchParams(window.location.search);
  const initialQuery = searchParams.get('q');
  const [hasStartedInitialQuery, setHasStartedInitialQuery] = useState(false);
  const chatRef = useRef<{ sendMessage: (msg: string) => void } | null>(null);

  useEffect(() => {
    if (initialQuery && !hasStartedInitialQuery && user) {
      // Small delay to ensure chat is ready
      const timer = setTimeout(() => {
        if (chatRef.current) {
          chatRef.current.sendMessage(initialQuery);
          setHasStartedInitialQuery(true);
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [initialQuery, hasStartedInitialQuery, user]);

  const [attentionCheck, setAttentionCheck] = useState<{ question: string, expectedAnswer: string } | null>(null);
  const [showAttentionOverlay, setShowAttentionOverlay] = useState(false);
  const [attentionInput, setAttentionInput] = useState("");
  const [isVerifyingAttention, setIsVerifyingAttention] = useState(false);
  const [attentionFeedback, setAttentionFeedback] = useState<string | null>(null);

  const handleScrollAlert = useCallback(async (sectionName: string, speed: number | string, sectionId?: string) => {
    // Prevent multiple simultaneous checks
    if (showAttentionOverlay) return;

    setAiAlertMessage(`Whoa! You're moving through "${sectionName}" pretty fast (about ${speed} words/sec). Did you miss something important? I'm generating a quick check for you...`);
    
    try {
      // Find the content for this section to send to AI
      const sectionContent = topic?.pdfs?.flatMap(p => p.sections || []).find(s => s.section_id === sectionId)?.content_text || sectionName;
      
      const response = await api.generateAttentionCheck(sectionContent);
      if (response && response.check_question) {
        setAttentionCheck({
          question: response.check_question,
          expectedAnswer: response.expected_answer
        });
        setShowAttentionOverlay(true);
        setAiAlertMessage(""); // Clear alert once quiz is ready
      }
    } catch (err) {
      console.error("Failed to generate attention check:", err);
      // Fallback: just clear alert
      setTimeout(() => setAiAlertMessage(""), 2000);
    }
  }, [topic, showAttentionOverlay]);
  
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadType, setUploadType] = useState<'pdf' | 'video' | 'text'>('pdf');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Heartbeat tracking
  const visibleSecondsRef = useRef<number>(0);
  
  useEffect(() => {
    if (activeView !== 'focus' || !activeSectionId || !user) return;

    const interval = setInterval(() => {
        visibleSecondsRef.current += 1;
        
        // Every 5 seconds, send heartbeat
        if (visibleSecondsRef.current % 5 === 0) {
            authorizedFetch('/api/progress/update', {
                method: 'POST',
                body: JSON.stringify({
                    user_id: user.id,
                    document_id: topic?.pdfs?.[0]?.id,
                    section_id: activeSectionId,
                    scroll_percentage: 50, // Should be calculated
                    session_id: params?.courseId
                })
            });
        }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeView, activeSectionId, user, topic, params?.courseId, authorizedFetch]);

  useEffect(() => {
    // Load PDF.js script
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.async = true;
    document.body.appendChild(script);

    if (params?.courseId && params?.stepId) {
      getTopicData(params.courseId, params.stepId).then((data) => {
        setTopic(data.topic);
        setCourse(data.course);
        setTest(data.test);
        if (data.topic.pdfs && data.topic.pdfs.length > 0) {
            setPdfUrl(data.topic.pdfs[0].url);
            setFileName(data.topic.pdfs[0].filename);
        }
      });
    }

    return () => {
      if (document.body.contains(script)) document.body.removeChild(script);
    };
  }, [params?.courseId, params?.stepId]);

  const handleChatMessage = async (message: string): Promise<any> => {
    try {
      const context = {
        document_id: topic?.pdfs?.[0]?.id || "default",
        session_id: params?.courseId,
        active_section_id: activeSectionId
      };
      
      const response = await api.chatWithTutor(message, context);
      return response;
    } catch (error) {
      console.error('Chat error:', error);
      return "I'm sorry, I'm having trouble connecting to the AI service. Please try again later.";
    }
  };

  const [uploadTitle, setUploadTitle] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [textContent, setTextContent] = useState("");

  const handleResourceUpload = async () => {
    if (!user || !params?.courseId) return;
    if (uploadType !== 'text' && !selectedFile) return;
    if (uploadType === 'text' && !textContent) return;

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      if (uploadType === 'text') {
          const blob = new Blob([textContent], { type: 'text/markdown' });
          formData.append('file', blob, (uploadTitle || 'note') + '.md');
      } else {
          formData.append('file', selectedFile!);
      }
      
      formData.append('user_id', user.id);
      
      // Only append session_id if it's a valid UUID
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (course?.id && uuidRegex.test(course.id)) {
          formData.append('session_id', course.id);
      }
      
      formData.append('title', uploadTitle || (selectedFile ? selectedFile.name : 'Raw Note'));
      formData.append('is_public', 'false');

      await axios.post('/api/pdfs/upload', formData, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
          'Content-Type': 'multipart/form-data'
        },
        timeout: 600000, // 10 minutes timeout for large files
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percentCompleted);
          }
        }
      });

      // Refresh data
      getTopicData(params.courseId, params.stepId).then((data) => {
        setTopic(data.topic);
      });

      setIsUploadOpen(false);
      setSelectedFile(null);
      setTextContent("");
      setUploadTitle("");
    } catch (error) {
      console.error('Upload error:', error);
      alert(error instanceof Error ? error.message : 'Failed to upload resource');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleResourceClick = (res: any) => {
      setFileName(res.filename);
      setPdfUrl(res.url); // We use pdfUrl as the generic content URL
      
      const type = res.source_type || (res.url.toLowerCase().endsWith('.pdf') ? 'pdf' : 'video');
      setActiveResourceType(type);
      setActiveActiveView('focus');
  };

  const handleVerifyAttention = async () => {
    if (!attentionCheck || !attentionInput.trim()) return;
    
    setIsVerifyingAttention(true);
    setAttentionFeedback(null);
    try {
      // Use semantic verification
      const result = await api.verifyFlashcard(attentionInput, attentionCheck.expectedAnswer);
      if (result.is_correct || result.accuracy_score > 0.7) {
        setAttentionFeedback("Correct! You can proceed.");
        setTimeout(() => {
          setShowAttentionOverlay(false);
          setAttentionCheck(null);
          setAttentionInput("");
          setAttentionFeedback(null);
        }, 1500);
      } else {
        setAttentionFeedback(result.feedback || "That's not quite right. Try again!");
      }
    } catch (err) {
      console.error("Verification error:", err);
      // Fallback: simple inclusion check if AI fails
      if (attentionInput.toLowerCase().includes(attentionCheck.expectedAnswer.toLowerCase().split(' ')[0])) {
        setShowAttentionOverlay(false);
      } else {
        setAttentionFeedback("Hmm, I couldn't verify that. Check your answer again.");
      }
    } finally {
      setIsVerifyingAttention(false);
    }
  };

  return (
    <div className="flex h-full overflow-hidden font-sans relative">
        {/* Attention Check Overlay */}
        <AnimatePresence>
            {showAttentionOverlay && attentionCheck && (
                <motion.div 
                    initial={{ opacity: 0 }} 
                    animate={{ opacity: 1 }} 
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-[100] bg-background/80 flex items-center justify-center p-6"
                >
                    <motion.div 
                        initial={{ scale: 0.9, y: 20 }}
                        animate={{ scale: 1, y: 0 }}
                        className="max-w-md w-full bg-card border border-border shadow-2xl p-8 rounded-xl space-y-6"
                    >
                        <div className="flex items-center gap-3 text-primary mb-2">
                            <Sparkles className="w-6 h-6" />
                            <h2 className="text-xl font-bold uppercase tracking-tight">Attention Check</h2>
                        </div>
                        
                        <p className="text-lg font-medium leading-relaxed">
                            {attentionCheck.question}
                        </p>
                        
                        <div className="space-y-4">
                            <textarea 
                                value={attentionInput}
                                onChange={(e) => setAttentionInput(e.target.value)}
                                placeholder="Type your answer here..."
                                className="w-full h-32 p-4 rounded-lg border border-border bg-muted focus:ring-1 focus:ring-primary outline-none transition-all resize-none text-sm"
                            />
                            
                            {attentionFeedback && (
                                <Alert variant={attentionFeedback.includes("Correct") ? "default" : "destructive"} className="py-2 px-3">
                                    <AlertDescription className="text-xs">
                                        {attentionFeedback}
                                    </AlertDescription>
                                </Alert>
                            )}

                            <Button 
                                onClick={handleVerifyAttention} 
                                className="w-full h-12 text-md font-bold"
                                disabled={isVerifyingAttention || !attentionInput.trim()}
                            >
                                {isVerifyingAttention ? "Verifying..." : "Submit Answer"}
                            </Button>
                        </div>
                        
                        <p className="text-[10px] text-center text-muted-foreground uppercase tracking-widest">
                            Progress locked
                        </p>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>

        {/* Mini Sidebar */}
        <div className="w-14 flex-shrink-0 border-r border-border bg-card flex flex-col items-center py-4 space-y-4">
            <Button 
                variant={activeView === 'focus' ? 'secondary' : 'ghost'} 
                size="icon" 
                className="h-9 w-9 rounded-md"
                onClick={() => setActiveActiveView('focus')}
                title="Reader"
            >
                <BookOpen className="h-4 h-4" />
            </Button>
            <Button 
                variant={activeView === 'books' ? 'secondary' : 'ghost'} 
                size="icon" 
                className="h-9 w-9 rounded-md"
                onClick={() => setActiveActiveView('books')}
                title="Materials"
            >
                <FileText className="h-4 h-4" />
            </Button>
            <Button 
                variant={activeView === 'notes' ? 'secondary' : 'ghost'} 
                size="icon" 
                className="h-9 w-9 rounded-md"
                onClick={() => setActiveActiveView('notes')}
                title="Feed"
            >
                <PenTool className="h-4 h-4" />
            </Button>
            <Button 
                variant={activeView === 'tests' || activeView === 'quiz' ? 'secondary' : 'ghost'} 
                size="icon" 
                className="h-9 w-9 rounded-md"
                onClick={() => setActiveActiveView('tests')}
                title="Assessments"
            >
                <ClipboardCheck className="h-4 h-4" />
            </Button>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
            <div className="flex-[7] border-r border-border overflow-hidden h-full flex flex-col">
                {activeView === 'focus' && (
                    pdfUrl ? (
                        <>
                            <div className="bg-card border-b border-border px-4 py-2 flex-shrink-0 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Badge variant="outline" className="text-[10px] uppercase text-primary border-primary/20">Live View</Badge>
                                    <span className="text-xs font-bold truncate max-w-[200px]">{fileName}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button variant="ghost" size="icon" onClick={() => setPdfUrl(null)} className="h-7 w-7"><X className="w-3.5 h-3.5" /></Button>
                                </div>
                            </div>
                            {activeResourceType === 'video' ? (
                                <VideoViewer key={pdfUrl} videoUrl={pdfUrl} authToken={localStorage.getItem('access_token')} />
                            ) : (
                                <PDFViewer 
                                    key={pdfUrl}
                                    pdfUrl={pdfUrl} 
                                    onSectionVisible={setActiveSectionId} 
                                    onScrollSpeedAlert={handleScrollAlert}
                                    sections={topic?.pdfs?.find(p => p.url === pdfUrl || p.id === pdfUrl.split('/').pop()?.replace('.pdf', ''))?.sections} 
                                    authToken={localStorage.getItem('access_token')}
                                />
                            )}
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-6">
                            <div className="w-20 h-20 bg-muted rounded-xl flex items-center justify-center">
                                <BookOpen className="w-10 h-10 text-muted-foreground" />
                            </div>
                            <div className="max-w-sm">
                                <h2 className="text-xl font-bold">No Resource Active</h2>
                                <p className="text-muted-foreground mt-2 text-sm">Select a document from resources or upload a new one to start your focus session.</p>
                            </div>
                            <Button variant="outline" onClick={() => setActiveActiveView('books')}>Browse Resources</Button>
                        </div>
                    )
                )}

                {activeView === 'books' && (
                    <div className="flex-1 flex flex-col bg-background p-6">
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <h2 className="heading-1">Course Materials</h2>
                                <p className="text-xs text-muted-foreground uppercase font-bold tracking-tighter">Resources assigned to this module</p>
                            </div>
                            
                            <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
                                <DialogTrigger asChild>
                                    <Button className="gap-2"><Plus className="w-4 h-4" /> Add Material</Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Upload New Material</DialogTitle>
                                        <DialogDescription>
                                            Add a PDF, video, or note to your learning session.
                                        </DialogDescription>
                                    </DialogHeader>
                                    {isUploading ? (
                                        <div className="space-y-6 py-12 flex flex-col items-center justify-center">
                                            <div className="w-full max-w-xs space-y-4">
                                                <div className="flex justify-between text-sm font-medium">
                                                    <span>{uploadProgress < 100 ? 'Uploading...' : 'Processing...'}</span>
                                                    <span>{uploadProgress}%</span>
                                                </div>
                                                <Progress value={uploadProgress} className="h-2" />
                                                <p className="text-xs text-muted-foreground text-center">
                                                    {uploadProgress < 100 
                                                        ? `Please wait while we upload your ${uploadType === 'pdf' ? 'document' : uploadType === 'video' ? 'video' : 'note'}.`
                                                        : "Upload complete! Now parsing and extracting content. This may take a moment for large files."
                                                    }
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <div className="space-y-6 py-4">
                                                <div className="space-y-3">
                                                    <Label>Resource Type</Label>
                                                    <RadioGroup value={uploadType} onValueChange={(v:any) => setUploadType(v)} className="flex gap-4">
                                                        <div className="flex items-center space-x-2">
                                                            <RadioGroupItem value="pdf" id="pdf" />
                                                            <Label htmlFor="pdf" className="flex items-center gap-1"><FileIcon className="w-3 h-3" /> PDF</Label>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <RadioGroupItem value="video" id="video" />
                                                            <Label htmlFor="video" className="flex items-center gap-1"><Video className="w-3 h-3" /> Video</Label>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <RadioGroupItem value="text" id="text" />
                                                            <Label htmlFor="text" className="flex items-center gap-1"><FileText className="w-3 h-3" /> Text/MD</Label>
                                                        </div>
                                                    </RadioGroup>
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Title</Label>
                                                    <Input 
                                                        placeholder="Enter resource title" 
                                                        value={uploadTitle}
                                                        onChange={(e) => setUploadTitle(e.target.value)}
                                                    />
                                                </div>
                                                
                                                {uploadType === 'text' ? (
                                                    <div className="space-y-2">
                                                        <Label>Content (Markdown supported)</Label>
                                                        <textarea 
                                                            className="w-full h-40 p-3 rounded-xl border border-border bg-card font-mono text-sm focus:ring-2 focus:ring-primary outline-none"
                                                            placeholder="Paste or type your content here..."
                                                            value={textContent}
                                                            onChange={(e) => setTextContent(e.target.value)}
                                                        />
                                                    </div>
                                                ) : (
                                                    <div 
                                                        className={`border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:bg-muted/50 transition-colors ${selectedFile ? 'border-primary bg-primary/5' : ''}`}
                                                        onClick={() => {
                                                            const input = document.createElement('input');
                                                            input.type = 'file';
                                                            input.accept = uploadType === 'pdf' ? '.pdf' : '.mp4,.mov,.avi';
                                                            input.onchange = (e: any) => setSelectedFile(e.target.files[0]);
                                                            input.click();
                                                        }}
                                                    >
                                                        <Upload className={`w-8 h-8 mx-auto mb-2 ${selectedFile ? 'text-primary' : 'text-muted-foreground'}`} />
                                                        <p className="text-sm font-medium">
                                                            {selectedFile ? selectedFile.name : `Select your ${uploadType.toUpperCase()} file`}
                                                        </p>
                                                        {selectedFile && (
                                                            <p className="text-xs text-muted-foreground mt-1">
                                                                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                                                            </p>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                            <DialogFooter>
                                                <Button 
                                                    onClick={handleResourceUpload} 
                                                    disabled={uploadType === 'text' ? !textContent : !selectedFile}
                                                >
                                                    Upload Resource
                                                </Button>
                                            </DialogFooter>
                                        </>
                                    )}
                                </DialogContent>
                            </Dialog>
                        </div>

                        <ScrollArea className="flex-1 pr-2">
                            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 pb-8">
                                {topic?.pdfs?.map(pdf => (
                                    <div key={pdf.id} className="p-4 rounded-lg border border-border bg-card hover:border-primary/50 transition-all cursor-pointer group shadow-none" onClick={() => handleResourceClick(pdf)}>
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-md bg-muted border border-border flex items-center justify-center shrink-0">
                                                {pdf.source_type === 'video' ? <Video className="w-4 h-4 text-primary" /> : <FileIcon className="w-4 h-4 text-primary" />}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-bold truncate group-hover:text-primary transition-colors">{pdf.filename}</p>
                                                <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-black">
                                                    {pdf.source_type === 'video' ? 'Video' : `PDF • ${pdf.pages || 0} Pages`}
                                                </p>
                                            </div>
                                            <ChevronRight className="w-4 h-4 text-muted-foreground" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    </div>
                )}

                {activeView === 'notes' && (
                    <div className="flex-1 flex flex-col bg-background p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="heading-1 flex items-center gap-2"><PenTool className="text-primary w-5 h-5" /> Course Feed</h2>
                            <Button size="sm" variant="outline" className="h-8 gap-2 text-xs"><Sparkles className="w-3.5 h-3.5" /> AI Summary</Button>
                        </div>
                        
                        <div className="mb-6 p-4 bg-muted border border-border rounded-lg">
                            <div className="flex items-center gap-2 mb-1.5">
                                <Bell className="w-3 h-3 text-primary" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-primary">Announcement</span>
                            </div>
                            <p className="text-xs font-medium italic opacity-80">"Please review Section 2.3 before tomorrow's live session."</p>
                        </div>

                        <ScrollArea className="flex-1 pr-2">
                            <div className="space-y-4">
                                <div className="p-4 rounded-lg border border-border bg-card space-y-3 shadow-none">
                                    <div className="flex items-center justify-between">
                                        <Badge variant="outline" className="text-[9px] uppercase tracking-tighter border-border">System Note</Badge>
                                        <span className="text-[10px] text-muted-foreground font-bold">10m ago</span>
                                    </div>
                                    <div className="text-sm leading-relaxed outline-none" contentEditable>
                                        Fundamental thermodynamics relies on 3 main laws.
                                    </div>
                                    <div className="flex gap-2">
                                        <Button variant="ghost" size="sm" className="h-6 text-[9px] bg-muted">Edit</Button>
                                        <Button variant="ghost" size="sm" className="h-6 text-[9px] text-primary hover:bg-muted">Ask AI</Button>
                                    </div>
                                </div>
                            </div>
                        </ScrollArea>
                    </div>
                )}

                {activeView === 'tests' && (
                    <div className="flex-1 flex flex-col bg-background p-6">
                        <h2 className="heading-1 mb-6">Assessments</h2>
                        <div className="space-y-3">
                            <div className="p-4 rounded-lg border border-border bg-card flex items-center justify-between cursor-pointer hover:border-primary/50 transition-colors shadow-none" onClick={() => setActiveActiveView('quiz')}>
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-md bg-muted border border-border flex items-center justify-center text-primary"><ClipboardCheck className="w-5 h-5" /></div>
                                    <div>
                                        <p className="text-sm font-bold">Module Proficiency Test</p>
                                        <p className="text-[10px] text-muted-foreground uppercase font-black">Course Assigned • 10 Questions</p>
                                    </div>
                                </div>
                                <Button size="sm" variant="outline" className="h-8">Start Now</Button>
                            </div>
                            
                            <div className="pt-8">
                                <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3">Recent Results</h3>
                                <div className="p-3 rounded-lg border border-border bg-muted/30 flex items-center justify-between opacity-80">
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-md bg-green-500/10 flex items-center justify-center text-green-600 font-bold text-xs">85%</div>
                                        <p className="text-xs font-medium">Laws of Thermodynamics</p>
                                    </div>
                                    <span className="text-[9px] text-muted-foreground font-bold">Yesterday</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeView === 'quiz' && <QuizView questions={test?.questions} onBack={() => setActiveActiveView('tests')} />}
            </div>

            {/* Right Pane: AI Assistant */}
            <div className="flex-[3] flex flex-col overflow-hidden h-full bg-background border-l border-border">
                <div className="bg-background px-4 py-3 flex items-center justify-between flex-shrink-0">
                    <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-info" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Tutor Assistant</span>
                    </div>
                </div>
                <div className="flex-1 overflow-hidden relative">
                    <ChatInterface onSendMessage={handleChatMessage} addBotMessage={aiAlertMessage} />
                </div>
            </div>
        </div>
    </div>
  );
}
