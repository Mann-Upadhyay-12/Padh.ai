import { Search, Sun, Moon, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation } from "wouter";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Header() {
  const { actualTheme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const isTeacher = user?.role === "teacher" || user?.role === "faculty";

  const openCommandPalette = () => {
    window.dispatchEvent(new CustomEvent("open-command-palette"));
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-md">
      <div className="flex h-14 items-center justify-between px-4 md:px-8">
        <div className="flex items-center xl:gap-8 gap-4">
          <Link href="/" className="flex items-center gap-2 group" data-testid="link-home">
            <div 
              className="w-7 h-7 bg-foreground rounded flex items-center justify-center transition-transform group-hover:scale-95" 
            >
              <span className="text-background font-bold text-sm tracking-tighter">P</span>
            </div>
            <span className="text-lg font-bold tracking-tighter mr-4">Padh.ai</span>
          </Link>
          
          {/* Logical Primary Navigation */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold tracking-wide text-muted-foreground">
            <Link href="/" className={`transition-colors hover:text-foreground ${location === '/' ? 'text-primary' : ''}`}>Dashboard</Link>
            {isTeacher && (
              <Link href="/teacher/dashboard" className={`transition-colors hover:text-foreground ${location.startsWith('/teacher') ? 'text-primary' : ''}`}>Teacher Dashboard</Link>
            )}
            <Link href="/library" className={`transition-colors hover:text-foreground ${location.startsWith('/library') ? 'text-primary' : ''}`}>My Library</Link>
          </nav>
        </div>

        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={openCommandPalette}
                className="hidden md:flex items-center gap-2 text-muted-foreground hover:text-foreground h-9 px-3"
                data-testid="button-search"
              >
                <Search className="h-4 w-4" />
                <span className="text-sm">Search</span>
                <kbd className="ml-2 pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                  <span className="text-xs">⌘</span>K
                </kbd>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Search and quick actions</p>
            </TooltipContent>
          </Tooltip>

          <Button
            variant="ghost"
            size="icon"
            onClick={openCommandPalette}
            className="md:hidden h-9 w-9"
            data-testid="button-search-mobile"
          >
            <Search className="h-4 w-4" />
          </Button>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="h-9 w-9"
                data-testid="button-theme-toggle"
                aria-label={`Switch to ${actualTheme === "light" ? "dark" : "light"} mode`}
              >
                {actualTheme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Toggle theme</p>
            </TooltipContent>
          </Tooltip>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-9 gap-2">
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <span className="hidden sm:inline text-sm font-medium">{user.firstName}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem asChild>
                  <Link href="/@me/profile" className="w-full cursor-pointer font-semibold">
                    My Account
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/library" className="w-full cursor-pointer">
                    My Library
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings" className="w-full cursor-pointer">
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/support" className="w-full cursor-pointer">
                    Support
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-destructive cursor-pointer">
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              variant="default"
              size="sm"
              asChild
              className="h-9"
              data-testid="button-login"
            >
              <Link href="/login">Login</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
