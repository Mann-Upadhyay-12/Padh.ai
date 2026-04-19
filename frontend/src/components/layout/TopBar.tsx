import { useLocation, Link } from 'wouter';
import { Search, GraduationCap, User } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useViewMode } from '@/hooks/use-view-mode';
import { cn } from '@/lib/utils';

// Derive a human-readable breadcrumb from current path
function useBreadcrumb(): string {
  const [location] = useLocation();
  if (location === '/') return 'Home';
  if (location === '/library') return 'Knowledge Vault';
  if (location === '/settings') return 'Settings';
  if (location.startsWith('/teacher')) return 'Teacher Studio';
  if (location.startsWith('/enroll')) return 'Enroll';
  if (location.includes('/flashcards')) return 'Neural Cards';
  if (location.includes('/mindmaps')) return 'Mind Map';
  if (location.includes('/quiz')) return 'Assessment Lab';
  if (location.includes('/notes')) return 'Notes Generator';
  if (location.includes('/summary')) return 'Summary';
  if (location.includes('/@me/content/')) return 'Course Workspace';
  return 'Padh.ai';
}

export function TopBar() {
  const { user } = useAuth();
  const { viewAs, toggle } = useViewMode();
  const breadcrumb = useBreadcrumb();

  if (!user) return null;

  const openPalette = () => window.dispatchEvent(new CustomEvent('open-command-palette'));

  return (
    <div className="h-14 shrink-0 flex items-center justify-between px-6 border-b border-border/30 bg-background/60 backdrop-blur-xl sticky top-0 z-50">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground text-xs font-semibold">{breadcrumb}</span>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2">
        {/* ⌘K search */}
        <button
          onClick={openPalette}
          className="hidden sm:flex items-center gap-2 h-7 px-3 rounded-lg bg-muted/40 border border-border/50 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-all"
        >
          <Search className="w-3 h-3" />
          <span>Search</span>
          <kbd className="ml-1 text-[9px] font-mono bg-background/60 px-1 py-0.5 rounded border border-border/50">⌘K</kbd>
        </button>

        {/* Teacher / Student toggle */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-muted/40 border border-border/50">
          <button
            onClick={() => viewAs !== 'student' && toggle()}
            className={cn(
              "flex items-center gap-1.5 h-6 px-2.5 rounded-lg text-[11px] font-bold transition-all",
              viewAs === 'student'
                ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <User className="w-3 h-3" />
            Student
          </button>
          <button
            onClick={() => viewAs !== 'teacher' && toggle()}
            className={cn(
              "flex items-center gap-1.5 h-6 px-2.5 rounded-lg text-[11px] font-bold transition-all",
              viewAs === 'teacher'
                ? "bg-amber-500 text-white shadow-sm shadow-amber-500/30"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <GraduationCap className="w-3 h-3" />
            Teacher
          </button>
        </div>
      </div>
    </div>
  );
}
