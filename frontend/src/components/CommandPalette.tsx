import { useEffect, useState, useCallback } from "react";
import { useLocation } from "wouter";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Home,
  BookOpen,
  FileText,
  Settings,
  Sun,
  Moon,
  Brain,
  Network,
  FlipHorizontal,
  PlusCircle,
} from "lucide-react";
import { useTheme } from "@/hooks/use-theme";

interface CommandPaletteProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function CommandPalette({ open: controlledOpen, onOpenChange }: CommandPaletteProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [, navigate] = useLocation();
  const { actualTheme, setTheme } = useTheme();

  const [isFlashcardOpen, setIsFlashcardOpen] = useState(false);
  const [isMindMapOpen, setIsMindMapOpen] = useState(false);
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [topic, setTopic] = useState("");

  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = onOpenChange || setInternalOpen;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(!open);
      }
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, setOpen]);

  useEffect(() => {
    const handleCustomOpen = () => setOpen(true);
    window.addEventListener("open-command-palette", handleCustomOpen);
    return () => window.removeEventListener("open-command-palette", handleCustomOpen);
  }, [setOpen]);

  const runCommand = useCallback((command: () => void) => {
    setOpen(false);
    command();
  }, [setOpen]);

  return (
    <>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search or jump to..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          
          <CommandGroup heading="Create New...">
            <CommandItem onSelect={() => runCommand(() => setIsFlashcardOpen(true))}>
              <PlusCircle className="mr-2 h-4 w-4" />
              <span>Create Custom Flashcards</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setIsMindMapOpen(true))}>
              <PlusCircle className="mr-2 h-4 w-4" />
              <span>Create Custom Mind Map</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setIsQuizOpen(true))}>
              <PlusCircle className="mr-2 h-4 w-4" />
              <span>Create Custom Quiz</span>
            </CommandItem>
          </CommandGroup>


          <CommandGroup heading="Navigation">
          <CommandItem onSelect={() => runCommand(() => navigate("/"))}>
            <Home className="mr-2 h-4 w-4" />
            <span>Home</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate("/library"))}>
            <BookOpen className="mr-2 h-4 w-4" />
            <span>Library</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate("/settings"))}>
            <Settings className="mr-2 h-4 w-4" />
            <span>Settings</span>
          </CommandItem>
        </CommandGroup>

        <CommandGroup heading="Study Tools">
          <CommandItem onSelect={() => runCommand(() => navigate("/@me/content/1/flashcards"))}>
            <FlipHorizontal className="mr-2 h-4 w-4" />
            <span>Flashcards</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate("/@me/content/1/notes"))}>
            <FileText className="mr-2 h-4 w-4" />
            <span>Notes</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate("/@me/content/1/mindmaps"))}>
            <Network className="mr-2 h-4 w-4" />
            <span>Mind Maps</span>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => navigate("/@me/content/1/quiz"))}>
            <Brain className="mr-2 h-4 w-4" />
            <span>Quiz</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Theme">
          <CommandItem onSelect={() => runCommand(() => setTheme("light"))}>
            <Sun className="mr-2 h-4 w-4" />
            <span>Light Mode</span>
            {actualTheme === "light" && <span className="ml-auto text-xs text-primary">Active</span>}
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => setTheme("dark"))}>
            <Moon className="mr-2 h-4 w-4" />
            <span>Dark Mode</span>
            {actualTheme === "dark" && <span className="ml-auto text-xs text-primary">Active</span>}
          </CommandItem>
        </CommandGroup>
      </CommandList>
      </CommandDialog>

      <Dialog open={isFlashcardOpen} onOpenChange={setIsFlashcardOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Custom Flashcards</DialogTitle>
            <DialogDescription>Enter a topic to generate custom flashcards for study.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder="e.g. Mitochondria"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                setIsFlashcardOpen(false);
                setTopic("");
                navigate(`/@me/content/1/flashcards${topic ? '?topic=' + encodeURIComponent(topic) : ''}`);
              }}
            >
              Generate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Dialog open={isMindMapOpen} onOpenChange={setIsMindMapOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Custom Mind Map</DialogTitle>
            <DialogDescription>Enter a topic to generate an interactive mind map.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder="e.g. Software Architecture"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                setIsMindMapOpen(false);
                setTopic("");
                navigate(`/@me/content/1/mindmaps${topic ? '?topic=' + encodeURIComponent(topic) : ''}`);
              }}
            >
              Generate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isQuizOpen} onOpenChange={setIsQuizOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Custom Quiz</DialogTitle>
            <DialogDescription>Enter a topic to generate a quiz to test your knowledge.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder="e.g. European History"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                setIsQuizOpen(false);
                setTopic("");
                navigate(`/@me/content/1/quiz${topic ? '?topic=' + encodeURIComponent(topic) : ''}`);
              }}
            >
              Generate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function useCommandPalette() {
  const [open, setOpen] = useState(false);
  return { open, setOpen, toggle: () => setOpen((o) => !o) };
}
