import { useLocation, Link } from 'wouter';
import { Search } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';


function useBreadcrumb(): string {
  const [location] = useLocation();
  if (location === '/') return 'Home';
  if (location === '/library') return 'My Courses';
  if (location === '/settings') return 'Settings';
  if (location.startsWith('/teacher')) return 'Teacher Dashboard';
  if (location.startsWith('/enroll')) return 'Enroll';
  if (location.includes('/flashcards')) return 'Flashcards';
  if (location.includes('/mindmaps')) return 'Mind Map';
  if (location.includes('/quiz')) return 'Quizzes';
  if (location.includes('/notes')) return 'Notes';
  if (location.includes('/summary')) return 'Summary';
  if (location.includes('/@me/content/')) return 'Course Workspace';
  return 'Padh.ai';
}

export function TopBar() {
  const { user } = useAuth();
  const breadcrumb = useBreadcrumb();

  if (!user) return null;

  const openPalette = () => window.dispatchEvent(new CustomEvent('open-command-palette'));

  return (
    <div className="h-14 shrink-0 flex items-center justify-between px-6 bg-background sticky top-0 z-50">
      {}
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground text-xs font-semibold">{breadcrumb}</span>
      </div>

      {}
      <div className="flex items-center gap-3">
        {}
        <button
          onClick={openPalette}
          className="hidden sm:flex items-center gap-2 h-8 px-3 rounded-lg bg-muted/40 border border-border/50 text-xs text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-all"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Search</span>
          <kbd className="ml-1 text-[9px] font-mono bg-background/60 px-1 py-0.5 rounded border border-border/50">⌘K</kbd>
        </button>

        {}
        <Link href="/@me/profile">
          <div className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-full bg-muted/40 border border-border/50 hover:bg-muted/60 transition-all cursor-pointer group">
            <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-[10px] font-black text-primary-foreground shadow-sm">
              {user.firstName?.[0]?.toUpperCase()}{user.lastName?.[0]?.toUpperCase()}
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-black uppercase tracking-widest text-primary/80 leading-none mb-0.5 group-hover:text-primary transition-colors">{user.role}</span>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
