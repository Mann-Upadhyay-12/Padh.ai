import { motion } from "motion/react";
import { useState, useEffect } from "react";
import { DashboardMetrics } from "@/components/home/DashboardMetrics";
import { IntelligentRouting } from "@/components/home/IntelligentRouting";
import { ActiveProcesses } from "@/components/home/ActiveProcesses";
import { getUserCourses, type Course } from "@/lib/data";
import { useLocation } from "wouter";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

export default function Home() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [, navigate] = useLocation();

  useEffect(() => {
    getUserCourses().then((data) => {
      setCourses(data);
      setLoading(false);
    });
  }, []);

  return (
    <motion.div 
      className="w-full pb-20"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8 space-y-16 pt-10">
        
        {/* Row 1: Metrics */}
        <motion.div variants={itemVariants}>
          <DashboardMetrics />
        </motion.div>

        {/* Row 2: Intelligent Routing */}
        <motion.div variants={itemVariants}>
          <IntelligentRouting />
        </motion.div>
       
        {/* Row 3: Active Processes (Courses) */}
        <motion.div variants={itemVariants}>
          <ActiveProcesses courses={courses} />
        </motion.div>
       
        <motion.footer className="border-t border-border py-12 mt-16" variants={itemVariants}>
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              &copy; 2025 Padh.ai
            </p>
            <div className="flex gap-8 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              <a href="/privacy" className="hover:text-primary transition-colors">Privacy</a>
              <a href="/terms" className="hover:text-primary transition-colors">Terms</a>
              <a href="/support" className="hover:text-primary transition-colors">Support</a>
              <a href="/about" className="hover:text-primary transition-colors">About</a>
            </div>
          </div>
        </motion.footer>
      </div>
    </motion.div>
  );
}
