import { motion } from 'motion/react';
import { useState, useEffect } from 'react';
import { CheckCircle2, Circle, Edit3, FlipHorizontal, Network, ClipboardList, Users, Key } from 'lucide-react';
import { useLocation } from 'wouter';
import { getUserCourses, getSessionParticipants, type Course, type Participant } from '@/lib/data';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from '@/components/ui/breadcrumb';

const artifacts = [
  { id: 1, type: 'Notes', count: 0, icon: Edit3, path: '/notes' },
  { id: 2, type: 'Flashcards', count: 0, icon: FlipHorizontal, path: '/flashcards' },
  { id: 3, type: 'Mind Maps', count: 0, icon: Network, path: '/mindmaps' },
  { id: 4, type: 'Tests', count: 0, icon: ClipboardList, path: '/quiz' },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

export default function MinimalCoursePage({ params }: { params: { courseId: string } }) {
  const { courseId } = params;
  const [course, setCourse] = useState<Course | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [, setLocation] = useLocation();

  useEffect(() => {
    async function fetchData() {
      const courses = await getUserCourses();
      const found = courses.find(c => c.id === courseId || c.name === courseId);
      if (found) {
        setCourse(found);
        const parts = await getSessionParticipants(found.id);
        setParticipants(parts);
      }
      setLoading(false);
    }
    fetchData();
  }, [courseId]);

  if (loading) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  if (!course) {
    return (
      <div className="flex h-screen items-center justify-center flex-col gap-4">
        <h1 className="text-2xl font-bold">Course not found</h1>
        <button onClick={() => setLocation('/library')} className="text-primary hover:underline">
          Go back to Library
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Breadcrumb Header */}
      <div className="border-b sticky top-0 z-40 bg-background/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-8 py-4">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink 
                  onClick={() => setLocation('/')}
                  className="cursor-pointer hover:text-primary transition-colors"
                >
                  Home
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink 
                  onClick={() => setLocation('/library')}
                  className="cursor-pointer hover:text-primary transition-colors"
                >
                  Library
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink className="text-primary">{course.name}</BreadcrumbLink>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </div>

      {/* Main Content */}
      <motion.div 
        className="max-w-7xl mx-auto p-8"
        initial="hidden"
        animate="visible"
        variants={containerVariants}
      >
          {/* Header */}
          <motion.div className="mb-12" variants={itemVariants}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <h1 className="text-4xl font-bold mb-3">{course.name}</h1>
                <p className="text-muted-foreground">{course.description || "No description available."}</p>
              </div>
              {course.session_code && (
                <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 flex items-center gap-3">
                  <Key className="w-5 h-5 text-primary" />
                  <div>
                    <div className="text-[10px] uppercase font-bold text-primary/70">Course Code</div>
                    <div className="text-lg font-mono font-bold tracking-wider">{course.session_code}</div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Progress Bar */}
            <div className="flex items-center gap-4">
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-primary transition-all" 
                  initial={{ width: 0 }}
                  animate={{ width: `${course.progress}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                />
              </div>
              <span className="text-sm font-medium">{course.progress}%</span>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              {/* Learning Path */}
              <div className="mb-12">
                <h2 className="text-2xl font-semibold mb-6">Learning Path</h2>
                <div className="space-y-3">
                  {(course.topics || []).map((topic) => (
                    <motion.div
                      key={topic.id}
                      variants={itemVariants}
                      whileHover={{ scale: 1.01, x: 5 }}
                      className="flex items-center gap-4 p-4 bg-card border border-border rounded-lg hover:border-primary/50 transition-colors cursor-pointer"
                      onClick={() => setLocation(`/@me/content/${courseId}/${topic.name}`)}
                    >
                      {topic.progress === 'completed' ? (
                        <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                      )}
                      <span className={topic.progress === 'completed' ? 'text-foreground' : 'text-muted-foreground'}>
                        {topic.name}
                      </span>
                    </motion.div>
                  ))}
                  {course.topics?.length === 0 && (
                    <p className="text-muted-foreground italic">No topics found for this course.</p>
                  )}
                </div>
              </div>

              {/* Study Artifacts */}
              <div className="mb-12">
                <h2 className="text-2xl font-semibold mb-6">Study Materials</h2>
                <div className="grid grid-cols-2 gap-4">
                  {artifacts.map((artifact) => (
                    <motion.div
                      key={artifact.id}
                      variants={itemVariants}
                      whileHover={{ y: -5, borderColor: "hsl(var(--primary))" }}
                      className="bg-card border border-border rounded-lg p-6 text-center transition-colors cursor-pointer"
                      onClick={() => setLocation(`/@me/content/${courseId}${artifact.path}`)}
                    >
                      <artifact.icon className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
                      <div className="text-2xl font-bold mb-1">{artifact.count}</div>
                      <div className="text-sm text-muted-foreground">{artifact.type}</div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sidebar with Participants */}
            <motion.div className="space-y-8" variants={itemVariants}>
              <div className="bg-card border border-border rounded-xl p-6">
                <div className="flex items-center gap-2 mb-6">
                  <Users className="w-5 h-5 text-primary" />
                  <h2 className="text-xl font-semibold">Participants</h2>
                </div>
                <div className="space-y-4">
                  {participants.map((p) => (
                    <div 
                      key={p.user_id} 
                      className="flex items-center gap-3 cursor-pointer group"
                      onClick={() => setLocation(`/profile/${p.user_id}`)}
                    >
                      <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center border border-border overflow-hidden group-hover:border-primary/50 transition-colors">
                        {p.profile_picture_url ? (
                          <img src={p.profile_picture_url} alt={p.first_name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xs font-bold">{p.first_name[0]}{p.last_name[0]}</span>
                        )}
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <div className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                          {p.first_name} {p.last_name}
                        </div>
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${p.role === 'creator' ? 'bg-amber-500' : p.role === 'teacher' ? 'bg-blue-500' : 'bg-green-500'}`} />
                          {p.role}
                        </div>
                      </div>
                    </div>
                  ))}
                  {participants.length === 0 && (
                    <p className="text-sm text-muted-foreground italic">No participants yet.</p>
                  )}
                </div>
              </div>

              {/* Course Info Card */}
              <div className="bg-card border border-border rounded-xl p-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">Course Info</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Visibility</span>
                    <span className="font-medium capitalize">{course.visibility}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Enrolled</span>
                    <span className="font-medium">{participants.length} users</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
      </motion.div>
    </div>
  );
}