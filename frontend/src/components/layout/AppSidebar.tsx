import { motion, AnimatePresence } from "motion/react";
import { useState, useEffect } from "react";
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
  Bell,
  BookMarked,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { getUserCourses, type Course } from "@/lib/data";

const MASTER_COURSE_ID = "c12ce55d-ac6e-47c4-9b97-0ce34a34a050";

const mockNotifications: any[] = [];

interface NavItem {
  label: string;
  icon: React.ElementType;
  href: string;
  matchPrefixes?: string[];
  teacherOnly?: boolean;
  badge?: string;
}

const navItems: NavItem[] = [
  { label: "Home", icon: LayoutDashboard, href: "/" },
  { label: "My Library", icon: BookOpen, href: "/library", matchPrefixes: ["/library", "/@me/content"] },
  { label: "Teacher Dashboard", icon: GraduationCap, href: "/teacher/dashboard", matchPrefixes: ["/teacher"], teacherOnly: true },
  { label: "Enroll", icon: Users, href: "/enroll" },
];

const bottomItems: NavItem[] = [
  { label: "Notifications", icon: Bell, href: "/notifications" },
  { label: "Settings", icon: Settings, href: "/settings" },
];

export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [location] = useLocation();
  const { user } = useAuth();
  const { actualTheme, toggleTheme } = useTheme();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);

  useEffect(() => {
    if (user) {
      getUserCourses().then(data => {
        setCourses(data);
        setLoadingCourses(false);
      }).catch(() => setLoadingCourses(false));
    }
  }, [user]);

  const isTeacher = user?.role === "teacher" || user?.role === "faculty";
  const isActive = (item: NavItem) => {
    if (item.matchPrefixes) return item.matchPrefixes.some(p => location.startsWith(p));
    return location === item.href;
  };

  const visibleNav = navItems.filter(i => !i.teacherOnly || isTeacher);
  const initials = user ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() : '?';

  return (
    <motion.div
      className="relative flex-shrink-0 flex flex-col h-screen border-r border-border bg-card z-40 select-none w-[240px]"
      animate={{ width: collapsed ? 64 : 240 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
    >
      {}
      <div className="flex items-center h-16 px-4 shrink-0 overflow-hidden">
        <Link href="/" className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 shrink-0 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-black text-xl font-headline">U</span>
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="font-black tracking-tighter text-xl text-primary uppercase font-headline whitespace-nowrap"
              >
                UnPadh.ai
              </motion.span>
            )}
          </AnimatePresence>
        </Link>
      </div>

      {}
      <nav className="flex-1 flex flex-col gap-1 p-2 pt-4 overflow-y-auto scrollbar-hide">
        {visibleNav.map((item) => {
          const active = isActive(item);
          return (
            <Link key={item.href} href={item.href}>
              <div
                className={cn(
                  "flex items-center gap-3 h-11 px-3 rounded-lg cursor-pointer transition-all duration-200 group relative overflow-hidden",
                  active
                    ? "bg-primary text-primary-foreground font-bold"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                <item.icon className={cn("w-[18px] h-[18px] shrink-0 relative z-10")} />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={{ duration: 0.18 }}
                      className={cn("text-sm whitespace-nowrap relative z-10 font-bold tracking-tight")}
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </Link>
          );
        })}

        {}
        {!collapsed && courses.length > 0 && (
          <div className="mt-6 px-3">
            <div className="mb-2">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/40 font-headline">My Courses</span>
            </div>
            <div className="space-y-1">
              {courses.slice(0, 5).map(course => {
                const active = location.includes(`/@me/content/${course.id}`) || location.includes(`/@me/content/${course.name}`);
                return (
                  <Link key={course.id} href={`/@me/content/${course.id}/overview`}>
                    <div className={cn(
                      "flex items-center gap-2 h-9 px-2 rounded-lg cursor-pointer transition-all text-sm font-medium truncate",
                      active ? "bg-muted text-primary" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                    )}>
                      <BookMarked className={cn("w-3.5 h-3.5 shrink-0", active ? "text-primary" : "text-muted-foreground/50")} />
                      <span className="truncate">{course.name}</span>
                    </div>
                  </Link>
                );
              })}
              {courses.length > 5 && (
                <Link href="/library">
                  <div className="text-[10px] font-bold text-primary/70 hover:text-primary px-2 py-1 cursor-pointer uppercase tracking-wider">
                    + {courses.length - 5} more
                  </div>
                </Link>
              )}
            </div>
          </div>
        )}

        {}
        <div className="px-3 pt-6 pb-2">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/40 font-headline">Quick Actions</span>
        </div>

        {}
        {[
          { icon: Sparkles, label: "Focus Room", href: `/@me/content/${MASTER_COURSE_ID}/fundamentals-of-wave-mechanics` },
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

      {}
      <div className="p-2 pb-4 flex flex-col gap-1 shrink-0">
        {}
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
          const isNotifications = item.label === "Notifications";

          const content = (
            <div className={cn(
              "flex items-center gap-3 h-10 px-3 rounded-xl cursor-pointer transition-all text-muted-foreground hover:text-foreground hover:bg-accent/60 relative group w-full",
              active && !isNotifications && "text-primary"
            )}>
              <item.icon className="w-[18px] h-[18px] shrink-0" />
              <AnimatePresence>
                {!collapsed && (
                  <motion.div 
                    initial={{ opacity: 0 }} 
                    animate={{ opacity: 1 }} 
                    exit={{ opacity: 0 }} 
                    className="flex-1 flex items-center justify-between min-w-0"
                  >
                    <span className="text-sm font-medium whitespace-nowrap">
                      {item.label}
                    </span>
                    {item.badge && (
                      <span className="bg-primary text-primary-foreground text-[10px] font-black px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                        {item.badge}
                      </span>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
              {collapsed && item.badge && (
                <div className="absolute top-1 right-2 w-2 h-2 bg-primary rounded-full border border-card" />
              )}
            </div>
          );

          if (isNotifications) {
            return (
              <Popover key={item.label}>
                <PopoverTrigger asChild>
                  {content}
                </PopoverTrigger>
                <PopoverContent side={collapsed ? "right" : "top"} align={collapsed ? "start" : "center"} className="w-80 p-0 overflow-hidden shadow-2xl border-border bg-card">
                  <div className="px-4 py-3 border-b border-border bg-muted/30">
                    <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Notifications</h3>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {mockNotifications.length > 0 ? (
                      mockNotifications.map((n) => (
                        <div key={n.id} className="px-4 py-3 border-b border-border last:border-0 hover:bg-muted/50 transition-colors cursor-pointer group">
                          <div className="flex justify-between items-start mb-1">
                            <p className="text-sm font-bold group-hover:text-primary transition-colors">{n.title}</p>
                            <span className="text-[10px] text-muted-foreground">{n.time}</span>
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">{n.description}</p>
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-8 text-center">
                        <p className="text-xs text-muted-foreground italic font-body">No new notifications</p>
                      </div>
                    )}
                  </div>
                  {mockNotifications.length > 0 && (
                    <div className="px-4 py-2 bg-muted/20 text-center">
                      <button className="text-[10px] font-black uppercase tracking-widest text-primary hover:underline">Mark all as read</button>
                    </div>
                  )}
                </PopoverContent>
              </Popover>
            );
          }

          return (
            <Link key={item.href} href={item.href}>
              {content}
            </Link>
          );
        })}

        {}
        {user ? (
          <Link href="/@me/profile">
            <div className="flex items-center gap-3 h-12 px-2 rounded-lg cursor-pointer hover:bg-muted transition-all mt-2 overflow-hidden">
              <div className="w-8 h-8 shrink-0 rounded-lg bg-muted border border-border flex items-center justify-center">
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
        ) : (
          <Link href="/login">
            <div className="flex items-center gap-3 h-12 px-2 rounded-lg cursor-pointer hover:bg-muted transition-all mt-2 overflow-hidden">
              <div className="w-8 h-8 shrink-0 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Users className="w-4 h-4 text-primary" />
              </div>
              <AnimatePresence>
                {!collapsed && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 min-w-0">
                    <p className="text-sm font-bold">Sign In</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-black truncate">Guest User</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Link>
        )}
      </div>

      {}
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
