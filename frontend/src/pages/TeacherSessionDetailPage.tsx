import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getTeacherSessions, getSessionParticipants, getSessionDocuments, getSessionTelemetrics, uploadDocument, type TeacherSession, type Participant } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Users, BookOpen, Upload, ChevronLeft, Key, FileText, Play, AlertTriangle, CheckCircle2, MessageSquare, BarChart3, Star, ThumbsUp, ThumbsDown } from "lucide-react";
import { useLocation, useParams } from "wouter";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export default function TeacherSessionDetailPage() {
  const { user } = useAuth();
  const { sessionId } = useParams();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  
  const [session, setSession] = useState<TeacherSession | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [telemetrics, setTelemetrics] = useState<any>({ 
    students: [], 
    average_completion: 0, 
    mastery_data: [], 
    engagement_alerts: [] 
  });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<any>(null);

  useEffect(() => {
    async function fetchData() {
      if (!sessionId || !user) return;
      
      try {
        const sessions = await getTeacherSessions(user.id);
        const current = sessions.find(s => s.session_id === sessionId);
        if (current) {
          setSession(current);
          
          const [parts, docs, metrics] = await Promise.all([
            getSessionParticipants(sessionId),
            getSessionDocuments(sessionId),
            getSessionTelemetrics(sessionId)
          ]);
          
          setParticipants(parts);
          setDocuments(docs);
          setTelemetrics(metrics);
        } else {
          toast({ title: "Error", description: "Session not found", variant: "destructive" });
          navigate("/teacher/dashboard");
        }
      } catch (error) {
        console.error("Error fetching session details:", error);
      } finally {
        setLoading(false);
      }
    }
    
    fetchData();
  }, [sessionId, user]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !sessionId || !user) return;
    
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("user_id", user.id);
    formData.append("session_id", sessionId);
    formData.append("title", file.name);
    
    try {
      await uploadDocument(formData);
      toast({ title: "Success", description: "Document uploaded and processing" });
      
      setTimeout(async () => {
        const docs = await getSessionDocuments(sessionId);
        setDocuments(docs);
      }, 2000);
    } catch (error: any) {
      toast({ title: "Upload Failed", description: error.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const openReview = (submission: any) => {
    setSelectedSubmission(submission);
    setReviewDialogOpen(true);
  };

  const handleApproveGrade = () => {
    toast({ title: "Grade Approved", description: `Grade of ${selectedSubmission.ai_score} applied for ${selectedSubmission.student}` });
    setReviewDialogOpen(false);
  };

  if (loading) return <div className="p-8 text-center"><div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>Loading session details...</div>;
  if (!session) return <div className="p-8">Session not found</div>;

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
                <BreadcrumbLink 
                  onClick={() => navigate('/teacher/dashboard')}
                  className="cursor-pointer hover:text-primary transition-colors"
                >
                  Dashboard
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink className="text-primary">{session.title}</BreadcrumbLink>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </div>

      <div className="p-8 max-w-7xl mx-auto space-y-8 pb-20">
        <div className="flex justify-between items-start">
          <div>
            <Button 
              variant="ghost" 
              className="mb-4 pl-0 hover:bg-transparent" 
              onClick={() => navigate("/teacher/dashboard")}
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Back to Dashboard
            </Button>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-4xl font-bold">{session.title}</h1>
              <Badge className="bg-green-500/10 text-green-500 border-green-500/20 uppercase tracking-tighter">Active</Badge>
            </div>
            <p className="text-muted-foreground">{session.description || "No description provided."}</p>
          </div>
          
          <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 flex items-center gap-3">
            <Key className="w-6 h-6 text-primary" />
            <div>
              <div className="text-[10px] uppercase font-bold text-primary/70">Session Code</div>
              <div className="text-2xl font-mono font-bold tracking-widest">{session.session_code}</div>
            </div>
          </div>
        </div>

        {/* Engagement Alerts Banner */}
        {telemetrics.engagement_alerts && telemetrics.engagement_alerts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {telemetrics.engagement_alerts.map((alert: any, idx: number) => (
              <div key={idx} className={`flex items-start gap-3 p-4 rounded-lg border ${alert.severity === 'high' ? 'bg-red-500/5 border-red-500/20' : 'bg-amber-500/5 border-amber-500/20'}`}>
                <AlertTriangle className={`w-5 h-5 shrink-0 ${alert.severity === 'high' ? 'text-red-500' : 'text-amber-500'}`} />
                <div className="flex-1">
                  <div className="font-bold text-sm flex justify-between">
                    {alert.name} 
                    <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${alert.severity === 'high' ? 'bg-red-500/10 text-red-500' : 'bg-amber-500/10 text-amber-500'}`}>
                      {alert.severity} Risk
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">{alert.reason}</div>
                  <Button variant="link" size="sm" className="h-auto p-0 text-[11px] mt-1 text-primary">Message Student</Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-8">
            
            {/* Mastery Heatmap Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Concept Mastery Heatmap
                </CardTitle>
                <CardDescription>
                  Real-time mastery levels across key course concepts
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={telemetrics.mastery_data}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888833" />
                      <XAxis 
                        dataKey="concept" 
                        axisLine={false} 
                        tickLine={false} 
                        fontSize={12}
                        tick={{ fill: 'currentColor' }}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        fontSize={12}
                        tick={{ fill: 'currentColor' }}
                        domain={[0, 100]}
                      />
                      <Tooltip 
                        cursor={{ fill: '#88888811' }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-background border rounded-lg shadow-xl p-3 text-xs">
                                <div className="font-bold mb-1">{data.concept}</div>
                                <div className="flex justify-between gap-4">
                                  <span>Mastery:</span>
                                  <span className="font-bold text-primary">{data.mastery_score}%</span>
                                </div>
                                <div className="flex justify-between gap-4">
                                  <span>Struggling Students:</span>
                                  <span className="font-bold text-red-500">{data.struggling_students_count}</span>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey="mastery_score" radius={[4, 4, 0, 0]}>
                        {telemetrics.mastery_data.map((entry: any, index: number) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.mastery_score > 80 ? '#22c55e' : entry.mastery_score > 60 ? '#3b82f6' : '#ef4444'} 
                            fillOpacity={0.8}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Documents Section */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="w-5 h-5" />
                    Documents & Materials
                  </CardTitle>
                  <CardDescription>
                    Materials assigned to this session
                  </CardDescription>
                </div>
                <div className="relative">
                  <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    onChange={handleFileUpload}
                    disabled={uploading}
                  />
                  <Button 
                    asChild 
                    disabled={uploading}
                    variant="outline"
                  >
                    <label htmlFor="file-upload" className="cursor-pointer flex items-center gap-2">
                      <Upload className="w-4 h-4" />
                      {uploading ? "Uploading..." : "Upload Material"}
                    </label>
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {documents.length === 0 ? (
                  <div className="text-center py-8 border-2 border-dashed rounded-lg bg-muted/30">
                    <p className="text-muted-foreground italic">No documents uploaded yet.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {documents.map((doc) => (
                      <div key={doc.document_id} className="flex items-center justify-between p-4 bg-card border rounded-lg hover:border-primary/50 transition-colors">
                        <div className="flex items-center gap-3">
                          {doc.source_type === "video" ? (
                            <Play className="w-5 h-5 text-blue-500" />
                          ) : (
                            <FileText className="w-5 h-5 text-red-500" />
                          )}
                          <div>
                            <div className="font-medium">{doc.title}</div>
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">
                              {doc.source_type} • {doc.processing_status}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {doc.processing_status === 'completed' ? (
                            <Badge variant="secondary" className="bg-green-500/10 text-green-600 border-none font-normal text-[10px] h-5">
                              <CheckCircle2 className="w-3 h-3 mr-1" /> Ready
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-none font-normal text-[10px] h-5 animate-pulse">
                              Processing...
                            </Badge>
                          )}
                          <Button variant="ghost" size="sm" onClick={() => navigate(`/@me/content/${doc.document_id}/focus`)}>
                            Preview
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Subjective Grading Preview */}
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <MessageSquare className="w-5 h-5" />
                      Subjective Grading Queue
                    </CardTitle>
                    <CardDescription>
                      Review AI-suggested grades for subjective answers
                    </CardDescription>
                  </div>
                  <Badge className="bg-primary text-primary-foreground border-none">3 Pending</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { student: "Sarah Jenkins", question: "Explain the role of backpropagation in training deep neural networks.", ai_score: 85, ai_feedback: "Comprehensive explanation, but missed mentioning specific optimization variants like Adam or RMSprop.", answer: "Backpropagation is the fundamental algorithm used to train neural networks. It works by calculating the gradient of the loss function with respect to each weight by the chain rule, iterating backward from the last layer to the first. This allows the optimizer to update weights in the direction that minimizes error.", status: "pending" },
                    { student: "Michael Chen", question: "Compare CNN and RNN architectures for sequence modeling.", ai_score: 92, ai_feedback: "Excellent comparison, clearly highlights the structural differences and use cases.", answer: "CNNs use convolutional layers for feature extraction and are spatially invariant, while RNNs use recurrent connections to maintain state over time. For sequences, RNNs are naturally suited due to their temporal dependency handling, though CNNs with 1D filters can be faster for parallel processing.", status: "pending" }
                  ].map((item, i) => (
                    <div key={i} className="p-4 border rounded-lg bg-card/50 hover:bg-card transition-colors group">
                      <div className="flex justify-between items-start mb-2">
                        <div className="font-bold text-sm">{item.student}</div>
                        <div className="text-xs font-bold text-primary flex items-center gap-1">
                          <Star className="w-3 h-3 fill-primary" />
                          AI Suggested: {item.ai_score}/100
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground line-clamp-1 mb-3 italic">"{item.question}"</div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => openReview(item)}>Review Submission</Button>
                        <Button size="sm" className="h-7 text-[10px] bg-green-600 hover:bg-green-700" onClick={() => {
                          toast({ title: "Grade Approved", description: `Grade of ${item.ai_score} applied for ${item.student}` });
                        }}>Approve AI Grade</Button>
                      </div>
                    </div>
                  ))}
                  <Button variant="ghost" className="w-full text-xs text-muted-foreground hover:bg-transparent hover:text-primary">
                    View all submissions
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle>Class Telemetrics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Total Students</span>
                  <span className="font-bold">{telemetrics.students.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Materials</span>
                  <span className="font-bold">{documents.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Average Progress</span>
                  <span className="font-bold text-primary">{Math.round(telemetrics.average_completion)}%</span>
                </div>
                
                <div className="pt-4 border-t space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold">
                      <span>AVERAGE MASTERY</span>
                      <span className="text-primary">74%</span>
                    </div>
                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: '74%' }}></div>
                    </div>
                  </div>
                  
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold">
                      <span>ENGAGEMENT SCORE</span>
                      <span className="text-green-500">88%</span>
                    </div>
                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-green-500" style={{ width: '88%' }}></div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <Button className="w-full" variant="outline">
                    Generate Full Class Report
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Student List with Progress */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Student Progress</CardTitle>
              </CardHeader>
              <CardContent className="px-0">
                <div className="space-y-0 max-h-[400px] overflow-y-auto">
                  {telemetrics.students.length === 0 ? (
                    <div className="px-6 py-4 text-xs text-muted-foreground italic text-center">No students yet</div>
                  ) : telemetrics.students.map((s: any) => (
                    <div key={s.user_id} className="flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors border-b last:border-0">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shrink-0">
                        <span className="text-[10px] font-bold">{s.first_name[0]}{s.last_name[0]}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold truncate">{s.first_name} {s.last_name}</div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
                            <div className={`h-full ${s.overall_progress > 70 ? 'bg-green-500' : s.overall_progress > 40 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${s.overall_progress}%` }}></div>
                          </div>
                          <span className="text-[10px] font-mono text-muted-foreground w-6 text-right">{Math.round(s.overall_progress)}%</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Session Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button className="w-full justify-start h-9 text-xs" variant="ghost">
                  Edit Session Details
                </Button>
                <Button className="w-full justify-start h-9 text-xs" variant="ghost">
                  Manage Permissions
                </Button>
                <Button className="w-full justify-start h-9 text-xs" variant="ghost">
                  Archive Session
                </Button>
                <Button className="w-full justify-start h-9 text-xs text-destructive hover:text-destructive hover:bg-destructive/10" variant="ghost">
                  Permanently Delete
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Review Modal */}
      <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
        {selectedSubmission && (
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex justify-between items-center">
                Review Submission: {selectedSubmission.student}
                <Badge variant="outline" className="text-primary border-primary">{selectedSubmission.ai_score}/100 AI Score</Badge>
              </DialogTitle>
              <DialogDescription>
                Review AI grading and provide manual adjustments if needed.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 my-4">
              <div>
                <label className="text-xs font-bold uppercase text-muted-foreground block mb-2">Question</label>
                <div className="p-3 bg-muted rounded-lg text-sm italic font-medium">
                  {selectedSubmission.question}
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-muted-foreground block mb-2">Student Answer</label>
                <div className="p-4 border rounded-lg text-sm leading-relaxed">
                  {selectedSubmission.answer}
                </div>
              </div>
              <div className="bg-primary/5 p-4 rounded-lg border border-primary/20">
                <label className="text-xs font-bold uppercase text-primary block mb-2">AI Grading Rationale</label>
                <div className="text-xs leading-relaxed mb-3">
                  {selectedSubmission.ai_feedback}
                </div>
                <div className="flex gap-4">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-green-600">
                    <ThumbsUp className="w-3.5 h-3.5" /> Logical Flow
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-green-600">
                    <ThumbsUp className="w-3.5 h-3.5" /> Keyword Match
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-600">
                    <ThumbsDown className="w-3.5 h-3.5" /> Depth Missing
                  </div>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-muted-foreground block mb-2">Teacher Override / Feedback</label>
                <Textarea placeholder="Add optional comments for the student..." className="text-sm" />
              </div>
            </div>
            <DialogFooter className="flex justify-between sm:justify-between items-center">
              <div className="flex items-center gap-3">
                <label className="text-sm font-bold">Manual Score:</label>
                <input type="number" defaultValue={selectedSubmission.ai_score} className="w-16 h-9 rounded-md border bg-background px-3 py-1 text-sm shadow-sm transition-colors" />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setReviewDialogOpen(false)}>Cancel</Button>
                <Button onClick={handleApproveGrade}>Submit Grade</Button>
              </div>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
