import { motion } from "motion/react";
import { type Course } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

interface CourseCardProps {
  course: Course;
}

function CourseCard({ course }: CourseCardProps) {
  const [, setLocation] = useLocation();
  
  // Deterministic level based on progress for variety
  const level = course.progress > 80 ? "Advanced" : course.progress > 40 ? "Intermediate" : "Novice";
  const levelColor = level === "Advanced" ? "text-primary border-primary/30" : level === "Intermediate" ? "text-warning border-warning/30" : "text-info border-info/30";

  // Varied placeholders based on course name or ID
  const imageId = course.id.length % 5;
  const placeholders = [
    "https://images.unsplash.com/photo-1501504905252-473c47e087f8?w=800&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1532012197267-da84d127e765?w=800&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=800&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop"
  ];
  const imageUrl = placeholders[imageId];

  return (
    <motion.div 
      variants={itemVariants}
      className="bg-card border border-border hover:border-foreground/20 transition-all group flex flex-col rounded-xl overflow-hidden shadow-none"
    >
      <div className="h-40 w-full relative overflow-hidden bg-muted">
        <img 
          alt={course.name} 
          className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity duration-500 grayscale group-hover:grayscale-0" 
          src={imageUrl}
        />
        <div className={cn("absolute top-3 right-3 bg-background/80 backdrop-blur-sm border px-2 py-1 text-[9px] font-black tracking-widest uppercase rounded font-headline", levelColor)}>
          {level}
        </div>
      </div>
      <div className="p-5 flex flex-col flex-grow">
        <div className="mb-3">
          <span className="text-[9px] text-primary font-black uppercase tracking-[0.2em] font-headline">{course.college_id ? "Computer Science" : "General Study"}</span>
        </div>
        <h4 className="text-lg font-bold text-foreground mb-6 leading-snug tracking-tight line-clamp-2 font-headline">{course.name}</h4>
        
        <div className="mt-auto space-y-4">
          <div>
            <div className="flex justify-between text-[10px] font-black tracking-widest text-muted-foreground mb-2 uppercase font-headline">
              <span>Status</span>
              <span className="font-bold text-foreground">{course.progress}%</span>
            </div>
            <div className="w-full h-1 bg-muted overflow-hidden rounded-full">
              <div className="h-full bg-primary" style={{ width: `${course.progress}%` }}></div>
            </div>
          </div>
          <Button 
            className="w-full btn-primary h-9 text-[10px] font-black uppercase tracking-widest font-headline"
            onClick={() => setLocation(`/@me/content/${course.name}/overview`)}
          >
            Continue Learning
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

import { cn } from "@/lib/utils";

export function ActiveProcesses({ courses }: { courses: Course[] }) {
  const [, setLocation] = useLocation();

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <h3 className="text-lg font-headline font-semibold text-foreground tracking-wide">My Courses</h3>
        <Button 
          variant="ghost" 
          className="text-[10px] font-black tracking-widest text-primary hover:text-primary hover:bg-primary/5 uppercase font-headline"
          onClick={() => setLocation("/library")}
        >
          View All Courses
        </Button>
      </div>
      {courses.length === 0 ? (
        <div className="py-20 text-center border-2 border-dashed border-border rounded-xl font-headline">
           <p className="text-muted-foreground italic">No active courses detected.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {courses.map(course => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </section>
  );
}
