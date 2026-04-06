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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="heading-1">{dashboardTitle}</h1>
          <p className="text-muted-foreground">
            Manage your learning sessions and courses.
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <Card className="md:col-span-1">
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
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input 
                  id="description" 
                  value={newSession.description} 
                  onChange={(e) => setNewSession({...newSession, description: e.target.value})} 
                  placeholder="Optional details..."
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
              <Button type="submit" className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Create
              </Button>
            </CardContent>
          </form>
        </Card>

        <div className="md:col-span-2 space-y-4">
          <h2 className="heading-3">Your Active Items</h2>
          {loading ? (
            <p>Loading sessions...</p>
          ) : sessions.length === 0 ? (
            <p className="text-muted-foreground italic">No sessions created yet.</p>
          ) : (
            <div className="grid gap-4">
              {sessions.map(session => (
                <Card key={session.session_id}>
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <CardTitle>{session.title}</CardTitle>
                          {session.is_public ? (
                            <Globe className="w-4 h-4 text-muted-foreground" />
                          ) : (
                            <Lock className="w-4 h-4 text-muted-foreground" />
                          )}
                        </div>
                        <CardDescription>{session.description}</CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => navigate(`/@me/content/${session.title}/overview`)}
                          className="h-9 w-9"
                          title="View"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <div 
                          className="bg-primary/10 text-primary px-3 py-1 rounded-md font-mono font-bold flex items-center gap-2 cursor-pointer hover:bg-primary/20 transition-colors"
                          onClick={() => copyCode(session.session_code)}
                          title="Click to copy code"
                        >
                          {session.session_code}
                          <Copy className="w-3 h-3" />
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        0 Students
                      </div>
                      <div className="flex items-center gap-1">
                        <BookOpen className="w-4 h-4" />
                        0 Documents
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
