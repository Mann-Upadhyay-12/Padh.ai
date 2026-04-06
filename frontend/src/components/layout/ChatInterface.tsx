import { useState, useRef, useEffect, forwardRef, useImperativeHandle } from "react";
import { Send, MessageSquare, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface Message {
  id: number;
  text: string;
  sender: "user" | "bot";
  thinking?: string;
}

interface ChatInterfaceProps {
  title?: string;
  placeholder?: string;
  onSendMessage?: (message: string) => Promise<any>;
  addBotMessage?: string;
  alertMessage?: string;
  onCloseAlert?: () => void;
}

const ChatInterface = forwardRef(({
  title = "Chat",
  placeholder = "Ask me anything...",
  onSendMessage,
  addBotMessage,
  alertMessage,
  onCloseAlert,
}: ChatInterfaceProps, ref) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    sendMessage: (text: string) => {
      setInputValue(text);
      // We need to wait for state update or use current value
      // But handleSendMessage uses inputValue.
      // Better: refactor handleSendMessage to accept an optional text parameter.
      triggerSendMessage(text);
    }
  }));

  useEffect(() => {
    if (addBotMessage) {
      const botMessage: Message = {
        id: Date.now(),
        text: addBotMessage,
        sender: "bot",
      };
      setMessages((prev) => [...prev, botMessage]);
    }
  }, [addBotMessage]);

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({
        top: scrollAreaRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages, isLoading]);

  const triggerSendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now(),
      text: text,
      sender: "user",
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      let botResponse: string;
      let botThinking: string | undefined;

      if (onSendMessage) {
        const result = await onSendMessage(text);
        if (typeof result === "string") {
          botResponse = result;
        } else {
          botResponse = result.answer || result.response || result.message || (result ? JSON.stringify(result) : "Received empty response.");
          botThinking = result.thinking;
          if (result.suggested_follow_ups && result.suggested_follow_ups.length > 0) {
            botResponse += "\n\n**Follow-up questions:**\n- " + result.suggested_follow_ups.join("\n- ");
          }
        }
      } else {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        botResponse = "This is a placeholder response.";
      }
      
      const botMessage: Message = {
        id: Date.now() + 1,
        text: botResponse,
        sender: "bot",
        thinking: botThinking,
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      const errorMessage: Message = {
        id: Date.now() + 1,
        text: "Sorry, I encountered an error. Please try again.",
        sender: "bot",
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = () => {
    const text = inputValue;
    setInputValue("");
    triggerSendMessage(text);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex flex-col bg-background h-full overflow-hidden rounded-lg border border-border transition-all shadow-sm">
      {title && (
        <div className="bg-card/30 backdrop-blur-lg border-b border-border px-6 py-4 flex-shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MessageSquare className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          </div>
        </div>
      )}

      {alertMessage && (
        <div className="px-4 py-2 bg-primary/5 dark:bg-primary/10 border-b border-primary/20 animate-in fade-in slide-in-from-top-4 duration-300">
           <Alert variant="default" className="border-none bg-transparent py-2">
             <AlertDescription className="text-xs flex items-center justify-between gap-4">
                <span className="text-primary font-medium">{alertMessage}</span>
                <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={onCloseAlert}>
                   <X className="w-3 h-3" />
                </Button>
             </AlertDescription>
           </Alert>
        </div>
      )}

      <div ref={scrollAreaRef} className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
        {messages.length === 0 && !isLoading ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="bg-primary/10 p-4 rounded-full mb-4">
              <MessageSquare className="w-10 h-10 text-primary" />
            </div>
            <h3 className="text-lg font-medium text-foreground">Start the Conversation</h3>
            <p className="text-muted-foreground text-sm mt-1">
              Ask questions, get summaries, or request key points about your document.
            </p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "flex flex-col gap-2 animate-in fade-in slide-in-from-bottom-2 duration-300",
                message.sender === "user" ? "items-end" : "items-start"
              )}
            >
              {message.thinking && (
                <div className="max-w-[90%] mb-1">
                  <details className="group bg-muted/30 rounded-xl overflow-hidden border border-border/50">
                    <summary className="cursor-pointer px-4 py-2 text-xs font-medium text-muted-foreground hover:bg-muted/50 transition-colors list-none flex items-center gap-2">
                      <div className="w-1.5 h-1.5 bg-primary/40 rounded-full animate-pulse" />
                      Thinking...
                      <span className="ml-auto group-open:rotate-180 transition-transform text-[10px]">▼</span>
                    </summary>
                    <div className="px-4 pb-3 pt-1 text-xs text-muted-foreground/80 leading-relaxed italic border-t border-border/20 bg-muted/10 whitespace-pre-wrap">
                      {message.thinking}
                    </div>
                  </details>
                </div>
              )}
              <div
                className={cn(
                  "max-w-[90%] rounded-2xl px-4 py-2.5 shadow-sm",
                  message.sender === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                <div className="text-sm leading-relaxed whitespace-pre-wrap">{message.text}</div>
              </div>
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex items-start gap-3 justify-start animate-in fade-in duration-200">
            <div className="bg-muted text-muted-foreground rounded-2xl px-4 py-2.5">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-foreground/50 rounded-full animate-bounce delay-75" />
                <div className="w-2 h-2 bg-foreground/50 rounded-full animate-bounce delay-150" />
                <div className="w-2 h-2 bg-foreground/50 rounded-full animate-bounce delay-300" />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-border p-4 bg-card/30 backdrop-blur-lg flex-shrink-0">
        <div className="relative">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder={placeholder}
            disabled={isLoading}
            className="w-full pl-4 pr-12 py-3 bg-muted rounded-full focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-primary/50 transition-all disabled:bg-muted/50 disabled:cursor-not-allowed text-foreground placeholder:text-muted-foreground/80"
          />
          <button
            onClick={handleSendMessage}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-primary text-primary-foreground rounded-full hover:shadow-lg hover:scale-105 transition-all disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed"
            disabled={!inputValue.trim() || isLoading}
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
});

ChatInterface.displayName = "ChatInterface";
export default ChatInterface;
