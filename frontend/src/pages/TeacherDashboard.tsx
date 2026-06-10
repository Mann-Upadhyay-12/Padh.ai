import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { createCourseCohort, getCourseCohorts, type CourseCohort } from "@/lib/data";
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
  const [cohorts, setCohorts] = useState<CourseCohort[]>([]);
  const [loading, setLoading] = useState(true);
  const [newCohort, setNewCohort] = useState({ title: "", description: "", is_public: false });

  const isTeacher = user?.role === "teacher" || user?.role === "faculty";
  const dashboardTitle = "Teacher Dashboard";
  const createTitle = "Create New Course";
  const cohortLabel = "Course Title";

  useEffect(() => {
    if (user?.id) {
      getCourseCohorts(user.id).then(data => {
        setCohorts(data);
        setLoading(false);
      });
    }
  }, [user]);

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    try {
      const cohort = await createCourseCohort({
        ...newCohort,
        teacher_id: user.id,
        college_id: (user as any).college_id || "00000000-0000-0000-0000-000000000000", 
        course_cohort_type: user.role === "student" ? "restricted" : "progressive"
      });
      setCohorts([cohort, ...cohorts]);
      setNewCohort({ title: "", description: "", is_public: false });
      toast({ title: "Created", description: `Code: ${cohort.course_cohort_code}` });
    } catch (error) {
      toast({ title: "Error", description: "Failed to create", variant: "destructive" });
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: "Copied", description: "Code copied to clipboard" });
  };

  return (
    <div className="w-full pb-10">
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <h1 className="heading-1">{dashboardTitle}</h1>
            <p className="text-muted-foreground mt-1">
              Manage your courses, track student progress, and review AI insights.
            </p>
          </div>
          <div className="flex gap-4">
            <div className="text-right border-r pr-4 border-border/40">
              <div className="text-[10px] uppercase font-bold text-muted-foreground">Total Enrolled</div>
              <div className="text-2xl font-bold">{cohorts.reduce((acc, s) => acc + (s.student_count || 0), 0)}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase font-bold text-muted-foreground">Avg. Completion</div>
              <div className="text-2xl font-bold text-primary">
                {cohorts.length > 0 
                  ? Math.round(cohorts.reduce((acc, s: any) => acc + (s.average_progress || 0), 0) / cohorts.length) 
                  : 0}%
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
        <Card className="md:col-span-1 border-border bg-card shadow-none">
          <CardHeader>
            <CardTitle>{createTitle}</CardTitle>
            <CardDescription>
              Start a new course to begin teaching.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleCreateSession}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">{cohortLabel}</Label>
                <Input 
                  id="title" 
                  value={newCohort.title} 
                  onChange={(e) => setNewCohort({...newCohort, title: e.target.value})} 
                  placeholder="e.g. Physics 101"
                  required 
                  className="bg-background border-border"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input 
                  id="description" 
                  value={newCohort.description} 
                  onChange={(e) => setNewCohort({...newCohort, description: e.target.value})} 
                  placeholder="Optional details..."
                  className="bg-background border-border"
                />
              </div>
              <div className="space-y-3">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Visibility</Label>
                <RadioGroup 
                  defaultValue="private" 
                  onValueChange={(val) => setNewCohort({...newCohort, is_public: val === "public"})}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="private" id="r1" />
                    <Label htmlFor="r1" className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                      <Lock className="w-3.5 h-3.5" /> Private
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="public" id="r2" />
                    <Label htmlFor="r2" className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                      <Globe className="w-3.5 h-3.5" /> Public
                    </Label>
                  </div>
                </RadioGroup>
              </div>
              <Button type="submit" className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Create Course
              </Button>
            </CardContent>
          </form>
        </Card>

        <div className="md:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="heading-3">Your Active Courses</h2>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="h-8 text-[11px]">Filter</Button>
              <Button variant="outline" size="sm" className="h-8 text-[11px]">Sort</Button>
            </div>
          </div>
          {loading ? (
            <p>Loading courses...</p>
          ) : cohorts.length === 0 ? (
            <div className="text-center py-20 border-2 border-dashed rounded-xl bg-muted/20">
              <p className="text-muted-foreground italic">No courses created yet. Start by creating one on the left.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {cohorts.map((cohort: any) => (
                <Card key={cohort.course_cohort_id} className="hover:shadow-md transition-shadow group">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <CardTitle className="text-xl group-hover:text-primary transition-colors cursor-pointer" onClick={() => navigate(`/course/cohorts/${cohort.course_cohort_id}`)}>{cohort.title}</CardTitle>
                          {cohort.is_public ? (
                            <Globe className="w-3.5 h-3.5 text-muted-foreground" />
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-muted-foreground" />
                          )}
                          <div className="bg-primary/10 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">{cohort.course_cohort_type}</div>
                        </div>
                        <CardDescription className="line-clamp-1">{cohort.description || "No description provided."}</CardDescription>
                      </div>
                      <div className="flex items-center gap-3">
                        <div 
                          className="bg-muted text-foreground px-3 py-1.5 rounded-md font-mono text-xs font-bold flex items-center gap-2 cursor-pointer hover:bg-muted/80 transition-colors border border-border"
                          onClick={() => copyCode(cohort.course_cohort_code)}
                          title="Click to copy code"
                        >
                          {cohort.course_cohort_code}
                          <Copy className="w-3 h-3 text-muted-foreground" />
                        </div>
                        <Button 
                          variant="secondary" 
                          size="sm" 
                          onClick={() => navigate(`/course/cohorts/${cohort.course_cohort_id}`)}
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
                          <span className="font-medium text-foreground">{cohort.student_count || 0}</span> Students
                        </div>
                        <div className="flex items-center gap-1.5">
                          <BookOpen className="w-4 h-4 text-primary" />
                          <span className="font-medium text-foreground">{cohort.document_count || 0}</span> Materials
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 w-48">
                        <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-primary" 
                            style={{ width: `${cohort.average_progress || 0}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold">{Math.round(cohort.average_progress || 0)}%</span>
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
