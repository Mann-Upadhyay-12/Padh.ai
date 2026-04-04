import { Button } from "@/components/ui/button";
import { useModeSidebar } from "@/hooks/use-mode-sidebar";
import { Menu } from "lucide-react";

export function ToggleModeButton() {
  const { toggle: toggleMode } = useModeSidebar();
  return (
    <div className="fixed bottom-6 left-6 z-50 md:hidden">
      <Button
        variant="outline"
        size="icon"
        className="rounded-full w-12 h-12 shadow-xl border-border bg-background hover:bg-muted transition-all duration-200 group"
        data-testid="button-menu-toggle"
        onClick={toggleMode}
      >
        <Menu className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
      </Button>
    </div>
  );
}
