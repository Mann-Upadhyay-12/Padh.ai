import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  BookOpen,
  Settings,
  ChevronLeft,
  GraduationCap,
  Users,
  Sparkles,
  Sun,
  Moon,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

const MASTER_COURSE_ID = "c12ce55d-ac6e-47c4-9b97-0ce34a34a050";

interface NavItem {
  label: string;
  icon: React.ElementType;
  href: string;
  matchPrefix?: string;
  teacherOnly?: boolean;
  badge?: string;
}

const navItems: NavItem[] = [
  { label: "Home", icon: LayoutDashboard, href: "/" },
  { label: "Knowledge Vault", icon: BookOpen, href: "/library", matchPrefix: "/library" },
  { label: "Teacher Studio", icon: GraduationCap, href: "/teacher/dashboard", matchPrefix: "/teacher", teacherOnly: true },
  { label: "Enroll", icon: Users, href: "/enroll" },
];

const bottomItems: NavItem[] = [
  { label: "Settings", icon: Settings, href: "/settings" },
];

export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [location] = useLocation();
  const { user } = useAuth();
  const { actualTheme, toggleTheme } = useTheme();

  const isTeacher = user?.role === "teacher" || user?.role === "faculty";
  const isActive = (item: NavItem) => {
    if (item.matchPrefix) return location.startsWith(item.matchPrefix);
    return location === item.href;
  };

  const visibleNav = navItems.filter(i => !i.teacherOnly || isTeacher);
  const initials = user ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() : '?';

  return (
    <motion.div
      className="relative flex-shrink-0 flex flex-col h-screen border-r border-border/20 bg-card/30 backdrop-blur-xl z-40 select-none"
      animate={{ width: collapsed ? 64 : 240 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-border/40 shrink-0 overflow-hidden">
        <Link href="/" className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 shrink-0 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30">
            <span className="text-primary-foreground font-black text-lg">P</span>
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="font-black tracking-tighter text-xl text-foreground whitespace-nowrap"
              >
                Padh.ai
              </motion.span>
            )}
          </AnimatePresence>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 flex flex-col gap-1 p-2 pt-4 overflow-hidden">
        {visibleNav.map((item) => {
          const active = isActive(item);
          return (
            <Link key={item.href} href={item.href}>
              <div
                className={cn(
                  "flex items-center gap-3 h-11 px-3 rounded-xl cursor-pointer transition-all duration-200 group relative overflow-hidden",
                  active
                    ? "bg-primary/12 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
                )}
              >
                {active && (
                  <motion.div
                    layoutId="active-pill"
                    className="absolute inset-0 bg-primary/10 rounded-xl border border-primary/20"
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  />
                )}
                <item.icon className={cn("w-[18px] h-[18px] shrink-0 relative z-10", active && "text-primary")} />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={{ duration: 0.18 }}
                      className={cn("text-sm font-semibold whitespace-nowrap relative z-10", active && "text-primary")}
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </Link>
          );
        })}

        {/* Quick Actions divider */}
        {!collapsed && (
          <div className="mt-4 mb-2 px-3">
            <span className="overline">Quick Actions</span>
          </div>
        )}

        {/* Quick create tools — link to master course */}
        {[
          { icon: Sparkles, label: "AI Focus Room", href: `/@me/content/${MASTER_COURSE_ID}/fundamentals-of-wave-mechanics` },
        ].map(action => (
          <Link key={action.href} href={action.href}>
            <div className="flex items-center gap-3 h-10 px-3 rounded-xl cursor-pointer transition-all duration-200 text-muted-foreground hover:text-foreground hover:bg-accent/60">
              <action.icon className="w-[18px] h-[18px] shrink-0 text-primary/70" />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-sm font-medium whitespace-nowrap"
                  >
                    {action.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </Link>
        ))}
      </nav>

      {/* Bottom section */}
      <div className="p-2 pb-4 flex flex-col gap-1 border-t border-border/40 shrink-0">
        {/* Theme toggle */}
        <div
          onClick={toggleTheme}
          className="flex items-center gap-3 h-10 px-3 rounded-xl cursor-pointer text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-all"
        >
          {actualTheme === "dark" ? <Sun className="w-[18px] h-[18px] shrink-0" /> : <Moon className="w-[18px] h-[18px] shrink-0" />}
          <AnimatePresence>
            {!collapsed && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm font-medium whitespace-nowrap">
                {actualTheme === "dark" ? "Light Mode" : "Dark Mode"}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {bottomItems.map(item => {
          const active = location.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href}>
              <div className={cn("flex items-center gap-3 h-10 px-3 rounded-xl cursor-pointer transition-all text-muted-foreground hover:text-foreground hover:bg-accent/60", active && "text-primary")}>
                <item.icon className="w-[18px] h-[18px] shrink-0" />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm font-medium whitespace-nowrap">
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </Link>
          );
        })}

        {/* User avatar row */}
        {user && (
          <Link href="/@me/profile">
            <div className="flex items-center gap-3 h-12 px-2 rounded-xl cursor-pointer hover:bg-accent/60 transition-all mt-2 overflow-hidden">
              <div className="w-8 h-8 shrink-0 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center">
                <span className="text-primary font-black text-xs">{initials}</span>
              </div>
              <AnimatePresence>
                {!collapsed && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate">{user.firstName} {user.lastName}</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-black truncate">{user.role}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Link>
        )}
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition-all shadow-lg z-50"
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        <motion.div animate={{ rotate: collapsed ? 180 : 0 }} transition={{ duration: 0.25 }}>
          <ChevronLeft className="w-3 h-3" />
        </motion.div>
      </button>
    </motion.div>
  );
}
