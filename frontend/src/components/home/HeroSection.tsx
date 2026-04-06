import { motion } from "motion/react";
import { ArrowUp, Paperclip, Mic, Image as ImageIcon, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { promptSuggestions, type PromptSuggestion } from "@/lib/data";
import { useState, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import axios from "axios";

function PromptPill({ prompt, onClick, disabled }: { prompt: PromptSuggestion; onClick: () => void, disabled?: boolean }) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.95 }}
    >
      <Button
        variant="outline"
        size="sm"
        onClick={onClick}
        disabled={disabled}
        className="rounded-full text-xs font-normal hover:bg-primary/10 hover:text-primary hover:border-primary/50 transition-colors"
        data-testid={`button-prompt-${prompt.id}`}
      >
        {prompt.text}
      </Button>
    </motion.div>
  );
}

const containerVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: {
      duration: 0.6,
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 }
};

export function HeroSection() {
  const [inputValue, setInputValue] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { user, authorizedFetch } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const handlePromptClick = (text: string) => {
    setInputValue(text);
    textareaRef.current?.focus();
  };

  const handleFileSelect = () => {
    if (!user) {
      navigate("/login");
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0 || !user) return;

    setIsSubmitting(true);
    const file = files[0];

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('user_id', user.id);
      formData.append('title', file.name);
      formData.append('is_public', 'false');

      toast({
        title: "Uploading document",
        description: `Processing ${file.name}...`,
      });

      await axios.post('/api/pdfs/upload', formData, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      toast({
        title: "Upload successful",
        description: "Your document is ready for study.",
      });
      
      navigate("/library");
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: "Could not process document. Ensure you have teacher/admin permissions.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (!user) {
      navigate("/login");
      return;
    }
    handleFileUpload(e.dataTransfer.files);
  };

  const handleSubmit = async () => {
    if (!inputValue.trim()) return;
    
    if (!user) {
      navigate("/login");
      return;
    }

    setIsSubmitting(true);
    try {
      // Send initial message to chat service
      // We don't strictly NEED to wait for it here if we want a fast redirect,
      // but let's at least ensure we pass it to the next page correctly.
      
      // OPTIONAL: Warm up the backend
      authorizedFetch('/api/pdfs/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: inputValue,
          documentId: "general",
          sessionId: "general"
        })
      }).catch(e => console.error("Warming up chat failed", e));

      // Navigate to focus mode with the query in URL
      navigate(`/mode/focus?q=${encodeURIComponent(inputValue)}`);
    } catch (error) {
      console.error('Submit error:', error);
      toast({
        title: "Service Error",
        description: "Could not connect to AI assistant.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <motion.section 
      className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-20"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* Hero Text */}
      <motion.div className="text-center mb-16 max-w-3xl" variants={itemVariants}>
        <h1 className="heading-1 text-balance">
          Your personalized{" "}
          <span className="text-primary">study buddy</span>
        </h1>
      </motion.div>

      {/* Input Area */}
      <motion.div className="w-full max-w-3xl" variants={itemVariants}>
        <div
          className={`relative rounded-xl bg-card border-2 transition-all duration-300 shadow-lg ${
            isDragging
              ? "border-primary bg-primary/5 scale-[1.02]"
              : "border-border hover:border-primary/30"
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {isDragging && (
            <div className="absolute inset-0 rounded-lg bg-primary/10 flex items-center justify-center z-10 backdrop-blur-sm">
              <div className="text-center">
                <ImageIcon className="h-12 w-12 mx-auto mb-2 text-primary" />
                <p className="text-sm font-medium text-primary">Drop your files here</p>
              </div>
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSubmitting}
            placeholder="Ask anything or upload a file to get started..."
            className="min-h-[140px] w-full resize-none rounded-t-xl bg-transparent px-6 py-5 text-lg text-foreground placeholder:text-muted-foreground focus-visible:outline-none disabled:opacity-50"
            data-testid="input-chat"
          />

          {/* Action Bar */}
          <div className="border-t border-border px-4 py-3 flex items-center justify-between bg-muted/30 rounded-b-xl">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.txt"
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files)}
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={handleFileSelect}
                disabled={isSubmitting}
                className="h-10 w-10 rounded-lg hover:bg-secondary transition-all"
                title="Attach Document"
              >
                <Paperclip className="h-5 w-5 text-muted-foreground" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                disabled={isSubmitting}
                className="h-10 w-10 rounded-lg hover:bg-secondary transition-all"
                title="Images"
              >
                <ImageIcon className="h-5 w-5 text-muted-foreground" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                disabled={isSubmitting}
                className="h-10 w-10 rounded-lg hover:bg-secondary transition-all"
                title="Voice Input"
              >
                <Mic className="h-5 w-5 text-muted-foreground" />
              </Button>
            </div>
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Button
                size="icon"
                onClick={handleSubmit}
                className="h-11 w-11 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 shadow-md transition-all"
                disabled={!inputValue.trim() || isSubmitting}
              >
                {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowUp className="h-5 w-5" />}
              </Button>
            </motion.div>
          </div>
        </div>

        {/* Quick Prompts */}
        <motion.div className="mt-10" variants={itemVariants}>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="text-sm text-muted-foreground mr-2 hidden sm:inline">
              Try asking:
            </span>
            {promptSuggestions.map((prompt) => (
              <PromptPill
                key={prompt.id}
                prompt={prompt}
                disabled={isSubmitting}
                onClick={() => handlePromptClick(prompt.text)}
              />
            ))}
          </div>
        </motion.div>
      </motion.div>
    </motion.section>
  );
}
