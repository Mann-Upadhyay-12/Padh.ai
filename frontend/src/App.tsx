import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "@/lib/QueryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/use-theme";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { ViewModeProvider } from "@/hooks/use-view-mode";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { TopBar } from "@/components/layout/TopBar";
import Home from "@/pages/Home";
import CoursePage from "@/pages/CoursePage";
import LibraryPage from "./pages/LibraryPage";
import FocusMode from "./pages/FocusMode";
import TestMode from "./pages/TestMode";
import WorkMode from "./pages/ReviseMode";
import Notes from "./pages/Notes";
import Flashcards from "./pages/Flashcards";
import MindMaps from "./pages/MindMaps";
import TestReview from "./pages/TestReview";
import Summary from "./pages/Summary";
import Settings from "./pages/Settings";
import Quiz from "./pages/Quiz";
import LoginPage from "./pages/LoginPage";
import TempSignup from "./pages/TempSignup";
import TeacherDashboard from "./pages/TeacherDashboard";
import TeacherSessionDetailPage from "./pages/TeacherSessionDetailPage";
import EnrollPage from "./pages/EnrollPage";
import ProfilePage from "./pages/ProfilePage";
import Support from "./pages/Support";
import NotFound from "./pages/not-found";
import { CommandPalette } from "./components/CommandPalette";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { Toaster } from "@/components/ui/toaster";
import React from "react";

function KeyboardShortcutsProvider({ children }: { children: React.ReactNode }) {
  useKeyboardShortcuts();
  return <>{children}</>;
}

// ProtectedRoute: renders inside a <Route> so wouter params are in context
// AND passes params as props for components that use the prop pattern
const ProtectedRoute = ({
  component: Component,
  path,
}: {
  component: React.ComponentType<any>;
  path: string;
}) => {
  const { user, loading } = useAuth();
  return (
    <Route path={path}>
      {(params) => {
        if (loading) {
          return (
            <div className="flex-1 flex items-center justify-center min-h-screen">
              <div className="flex flex-col items-center gap-4">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-muted-foreground text-sm font-medium">Loading...</p>
              </div>
            </div>
          );
        }
        return user ? <Component params={params ?? {}} /> : <Redirect to="/login" />;
      }}
    </Route>
  );
};

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={LoginPage} />
      <Route path="/temp-signup" component={TempSignup} />
      <Route path="/support" component={Support} />

      <ProtectedRoute path="/library" component={LibraryPage} />
      <ProtectedRoute path="/settings" component={Settings} />
      <ProtectedRoute path="/@me" component={Settings} />
      <ProtectedRoute path="/@me/profile" component={ProfilePage} />
      <ProtectedRoute path="/@me/content" component={LibraryPage} />
      <ProtectedRoute path="/@me/content/:courseId" component={CoursePage} />
      <Route path="/@me/content/:courseId/overview">
        {(params) => <Redirect to={`/@me/content/${params.courseId}`} />}
      </Route>
      <ProtectedRoute path="/@me/content/:courseId/summary" component={Summary} />
      <ProtectedRoute path="/@me/content/:courseId/notes" component={Notes} />
      <ProtectedRoute path="/@me/content/:courseId/flashcards" component={Flashcards} />
      <ProtectedRoute path="/@me/content/:courseId/mindmaps" component={MindMaps} />
      <ProtectedRoute path="/@me/content/:courseId/quiz" component={Quiz} />
      <ProtectedRoute path="/@me/content/:courseId/tests" component={TestReview} />
      <ProtectedRoute path="/@me/content/:courseId/:stepId" component={FocusMode} />

      <ProtectedRoute path="/mode/focus" component={FocusMode} />
      <ProtectedRoute path="/mode/test" component={TestMode} />
      <ProtectedRoute path="/mode/revise" component={WorkMode} />
      <ProtectedRoute path="/teacher/dashboard" component={TeacherDashboard} />
      <ProtectedRoute path="/teacher/sessions/:sessionId" component={TeacherSessionDetailPage} />
      <ProtectedRoute path="/enroll" component={EnrollPage} />

      <Route component={NotFound} />
    </Switch>
  );
}

// Public routes that render fullscreen without sidebar/topbar
const FULLSCREEN_ROUTES = ["/login", "/temp-signup"];

function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, loading } = useAuth();

  const isFullscreen = FULLSCREEN_ROUTES.some((r) => location === r);

  if (isFullscreen || (!user && !loading)) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        {children}
        <Toaster />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden relative">
      <AppSidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <TopBar />
        <main className="flex-1 overflow-y-auto relative w-full">{children}</main>
      </div>
      <CommandPalette />
      <Toaster />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <ViewModeProvider>
            <TooltipProvider>
              <KeyboardShortcutsProvider>
                <AppLayout>
                  <Router />
                </AppLayout>
              </KeyboardShortcutsProvider>
            </TooltipProvider>
          </ViewModeProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
