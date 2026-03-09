import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "@/lib/QueryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/use-theme";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { Header } from "@/components/layout/Header";
import Home from "@/pages/Home";
import CoursePage from "@/pages/CoursePage";
import LibraryPage from "./pages/LibraryPage";
import { ModeSidebarProvider } from "@/hooks/use-mode-sidebar";
import FocusMode from "./pages/FocusMode";
import TestMode from "./pages/TestMode";
import WorkMode from "./pages/ReviseMode";
import { ModeSidebar } from "@/components/layout/ModeSidebar";
import { ToggleModeButton } from "./components/layout/ToggleModeButton";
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

// const ProtectedRoute = ({ component: Component, ...rest }: { component: React.ComponentType, path: string }) => {
//   const { user, loading } = useAuth();
//
//   if (loading) {
//     return <div>Loading...</div>;
//   }
//
//   if (!user) {
//     return <Redirect to="/login" />;
//   }
//
//   return <Route {...rest} component={Component} />;
// };
//
//
function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      
      <Route path="/library" component={LibraryPage} />
      <Route path="/mode/focus" component={FocusMode} />
      <Route path="/mode/test" component={TestMode} />
      <Route path="/mode/revise" component={WorkMode} />
      <Route path="/research" component={Home} />
      <Route path="/safety" component={Home} />
      <Route path="/business" component={Home} />
      <Route path="/developers" component={Home} />
      <Route path="/chatgpt" component={Home} />
      <Route path="/sora" component={Home} />
      <Route path="/stories" component={Home} />
      <Route path="/company" component={Home} />
      <Route path="/news" component={Home} />

      <Route path="/settings" component={Settings} />
      <Route path="/support" component={Support} />
      <Route path="/@me" component={Settings} />
      <Route path="/@me/profile" component={ProfilePage} />
      
      <Route path="/@me/content" component={LibraryPage} />
      <Route path="/@me/content/:courseId" component={CoursePage} />
      <Route path="/@me/content/:courseId/summary" component={Summary} />
      <Route path="/@me/content/:courseId/notes" component={Notes} />
      <Route path="/@me/content/:courseId/flashcards" component={Flashcards} />
      <Route path="/@me/content/:courseId/mindmaps" component={MindMaps} />
      <Route path="/@me/content/:courseId/quiz" component={Quiz} />
      <Route path="/@me/content/:courseId/tests" component={TestReview} />
      <Route path="/@me/content/:courseId/:stepId" component={FocusMode} />
      <Route path="/login" component={LoginPage} />
      <Route path="/temp-signup" component={TempSignup} />
      <Route path="/teacher/dashboard" component={TeacherDashboard} />
      <Route path="/enroll" component={EnrollPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <ModeSidebarProvider>
            <TooltipProvider>
              <KeyboardShortcutsProvider>
                <div className="flex min-h-screen flex-col bg-background">
                  <Header />
                  <div className="flex flex-1">
                    <ModeSidebar />
                    <main className="flex flex-1 flex-col">
                      <Router />
                    </main>
                    <ToggleModeButton />
                  </div>
                </div>
                <CommandPalette />
                <Toaster />
              </KeyboardShortcutsProvider>
            </TooltipProvider>
          </ModeSidebarProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
