import { useModeSidebar } from "@/hooks/use-mode-sidebar";
import { ModenavigationData, type NavItem } from "@/lib/data";
import { Link, useLocation } from "wouter";
function NavItemComponent({ item, onClick }: { item: NavItem; onClick?: () => void }) {
const [location] = useLocation();
const isActive = location === item.href;
return (
<Link href={item.href} onClick={onClick}>
<span
className={`block py-2.5 px-3 text-sm font-medium rounded-lg transition-all ${
isActive
           ? "bg-primary text-primary-foreground font-bold"
           : "text-muted-foreground hover:text-foreground hover:bg-muted"
}`}
data-testid={`link-nav-${item.id}`}
>{item.label}
</span>
</Link>
  );
}
export function ModeSidebar() {
const { isOpen, setIsOpen } = useModeSidebar();
const handleNavClick = () => {
setIsOpen(false); 
  };
return (
<>
{isOpen && (
<div
className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm md:hidden"
onClick={() => setIsOpen(false)}
data-testid="mode-sidebar-overlay"
/>
      )}
<aside
className={`fixed md:sticky top-14 left-0 z-40 h-[calc(100vh-3.5rem)] w-60 transform bg-background border-r border-border transition-transform duration-300 ease-in-out md:translate-x-0 ${
isOpen ? "translate-x-0" : "-translate-x-full"
}`}
data-testid="mode-sidebar"
>
<div className="flex h-full flex-col p-4 pt-6">
<div className="flex-1 overflow-y-auto scrollbar-hide">
<nav className="space-y-1">
{ModenavigationData.map((section) =>
section.items.map((item) => (
<NavItemComponent key={item.id} item={item} onClick={handleNavClick} />
                ))
              )}
</nav>
</div>
<div className="pt-4">
{}
</div>
</div>
</aside>
</>
  );
}
export default ModeSidebar;
