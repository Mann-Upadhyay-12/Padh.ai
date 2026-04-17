import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { createTeacherSession, getTeacherSessions, type TeacherSession } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Plus, Users, BookOpen, Copy, Globe, Lock, Eye } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useLocation } from "wouter";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from '@/components/ui/breadcrumb';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [sessions, setSessions] = useState<TeacherSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [newSession, setNewSession] = useState({ title: "", description: "", is_public: false });

  const isTeacher = user?.role === "teacher" || user?.role === "faculty";
  const dashboardTitle = "My Sessions & Courses";
  const createTitle = "Create New Session/Course";
  const sessionLabel = "Heading";

  useEffect(() => {
    if (user?.id) {
      getTeacherSessions(user.id).then(data => {
        setSessions(data);
        setLoading(false);
      });
    }
  }, [user]);

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    try {
      const session = await createTeacherSession({
        ...newSession,
        teacher_id: user.id,
        college_id: (user as any).college_id || "00000000-0000-0000-0000-000000000000", // Placeholder
        session_type: user.role === "student" ? "restricted" : "progressive"
      });
      setSessions([session, ...sessions]);
      setNewSession({ title: "", description: "", is_public: false });
      toast({ title: "Created", description: `Code: ${session.session_code}` });
    } catch (error) {
      toast({ title: "Error", description: "Failed to create", variant: "destructive" });
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: "Copied", description: "Code copied to clipboard" });
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b sticky top-0 z-40 bg-background/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-8 py-4">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink 
                  onClick={() => navigate('/')}
                  className="cursor-pointer hover:text-primary transition-colors"
                >
                  Home
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink className="text-primary">Teacher Dashboard</BreadcrumbLink>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </div>

      <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="heading-1">{dashboardTitle}</h1>
          <p className="text-muted-foreground">
            Manage your learning sessions, track student progress, and review AI insights.
          </p>
        </div>
        <div className="flex gap-4">
          <div className="text-right border-r pr-4">
            <div className="text-[10px] uppercase font-bold text-muted-foreground">Total Enrolled</div>
            <div className="text-2xl font-bold">{sessions.reduce((acc, s) => acc + (s.student_count || 0), 0)}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase font-bold text-muted-foreground">Avg. Completion</div>
            <div className="text-2xl font-bold text-primary">
              {sessions.length > 0 
                ? Math.round(sessions.reduce((acc, s: any) => acc + (s.average_progress || 0), 0) / sessions.length) 
                : 0}%
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <Card className="md:col-span-1 border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle>{createTitle}</CardTitle>
            <CardDescription>
              Start a new session or course to begin learning.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleCreateSession}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">{sessionLabel}</Label>
                <Input 
                  id="title" 
                  value={newSession.title} 
                  onChange={(e) => setNewSession({...newSession, title: e.target.value})} 
                  placeholder="e.g. Physics 101 - Fall 2026"
                  required 
                  className="bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input 
                  id="description" 
                  value={newSession.description} 
                  onChange={(e) => setNewSession({...newSession, description: e.target.value})} 
                  placeholder="Optional details..."
                  className="bg-background"
                />
              </div>
              <div className="space-y-3">
                <Label>Visibility</Label>
                <RadioGroup 
                  defaultValue="private" 
                  onValueChange={(val) => setNewSession({...newSession, is_public: val === "public"})}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="private" id="r1" />
                    <Label htmlFor="r1" className="flex items-center gap-1.5 cursor-pointer">
                      <Lock className="w-3.5 h-3.5" /> Private
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="public" id="r2" />
                    <Label htmlFor="r2" className="flex items-center gap-1.5 cursor-pointer">
                      <Globe className="w-3.5 h-3.5" /> Public
                    </Label>
                  </div>
                </RadioGroup>
                <p className="text-[11px] text-muted-foreground">
                  Public items can be found by anyone. Private items require a code.
                </p>
              </div>
              <Button type="submit" className="w-full shadow-lg shadow-primary/20">
                <Plus className="w-4 h-4 mr-2" />
                Create Session
              </Button>
            </CardContent>
          </form>
        </Card>

        <div className="md:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="heading-3">Your Active Sessions</h2>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="h-8 text-[11px]">Filter</Button>
              <Button variant="outline" size="sm" className="h-8 text-[11px]">Sort</Button>
            </div>
          </div>
          {loading ? (
            <p>Loading sessions...</p>
          ) : sessions.length === 0 ? (
            <div className="text-center py-20 border-2 border-dashed rounded-xl bg-muted/20">
              <p className="text-muted-foreground italic">No sessions created yet. Start by creating one on the left.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {sessions.map((session: any) => (
                <Card key={session.session_id} className="hover:shadow-md transition-shadow group">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <CardTitle className="text-xl group-hover:text-primary transition-colors cursor-pointer" onClick={() => navigate(`/teacher/sessions/${session.session_id}`)}>{session.title}</CardTitle>
                          {session.is_public ? (
                            <Globe className="w-3.5 h-3.5 text-muted-foreground" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-muted-foreground" />
                          )}
                          <div className="bg-primary/10 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">{session.session_type}</div>
                        </div>
                        <CardDescription className="line-clamp-1">{session.description || "No description provided."}</CardDescription>
                      </div>
                      <div className="flex items-center gap-3">
                        <div 
                          className="bg-muted text-foreground px-3 py-1.5 rounded-md font-mono text-xs font-bold flex items-center gap-2 cursor-pointer hover:bg-muted/80 transition-colors border border-border"
                          onClick={() => copyCode(session.session_code)}
                          title="Click to copy code"
                        >
                          {session.session_code}
                          <Copy className="w-3 h-3 text-muted-foreground" />
                        </div>
                        <Button 
                          variant="secondary" 
                          size="sm" 
                          onClick={() => navigate(`/teacher/sessions/${session.session_id}`)}
                          className="h-8"
                        >
                          Manage
                          <Eye className="w-3.5 h-3.5 ml-2" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-between items-center">
                      <div className="flex gap-6 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <Users className="w-4 h-4 text-primary" />
                          <span className="font-medium text-foreground">{session.student_count || 0}</span> Students
                        </div>
                        <div className="flex items-center gap-1.5">
                          <BookOpen className="w-4 h-4 text-primary" />
                          <span className="font-medium text-foreground">{session.document_count || 0}</span> Materials
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 w-48">
                        <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-primary" 
                            style={{ width: `${session.average_progress || 0}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold">{Math.round(session.average_progress || 0)}%</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
);
}
