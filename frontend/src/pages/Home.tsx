import { motion } from "motion/react";
import { useState, useEffect } from "react";
import { HeroSection } from "@/components/home/HeroSection";
import { FeaturedCarousel } from "@/components/home/FeaturedCarousel";
import { getUserCourses, type Course, type ContentCard as ContentCardType } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Plus, Users, Sparkles } from "lucide-react";
import { useLocation } from "wouter";
import { api } from "@/lib/api_client";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

export default function Home() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [recommendation, setRecommendation] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [, navigate] = useLocation();

  useEffect(() => {
    getUserCourses().then((data) => {
      setCourses(data);
      setLoading(false);
      
      // Build mastery map and available topics for AI recommendation
      const mastery: Record<string, number> = {};
      data.forEach(c => mastery[c.name] = c.progress / 100);
      
      const topics = data.map(c => c.name);

      if (topics.length > 0) {
        api.getRecommendation(mastery, topics).then(res => {
          setRecommendation(res.recommendation);
        }).catch(err => {
          console.error("AI Recommendation Error", err);
        });
      }
    });
  }, []);

  // Convert courses to ContentCard format
  const libraryCards: ContentCardType[] = courses.map((course) => ({
    id: course.id,
    title: course.name,
    description: course.description || "Study Course",
    image: `https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=800&auto=format&fit=crop`, // Placeholder image
    category: "Course",
    progress: course.progress,
    href: `/@me/content/${course.name}/overview`,
  }));

  return (
    <motion.div 
      className="flex-1 overflow-y-auto"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8">
        <motion.div className="pt-8" variants={itemVariants}>
          <HeroSection />
        </motion.div>

        {recommendation && (
          <motion.div 
            className="mt-8 p-6 rounded-2xl border border-primary/20 bg-primary/5 flex items-start gap-4"
            variants={itemVariants}
            whileHover={{ scale: 1.01, borderColor: "hsl(var(--primary) / 0.4)" }}
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-1">Up Next for You</h3>
              <p className="text-lg font-medium text-foreground">{recommendation}</p>
            </div>
            <Button className="ml-auto" size="sm" onClick={() => navigate("/mode/focus")}>Start Learning</Button>
          </motion.div>
        )}
       
        <motion.div className="pb-12 mt-12" variants={itemVariants}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
            <h2 className="text-2xl font-semibold tracking-tight">Your Library</h2>
            {libraryCards.length > 0 && (
              <div className="flex gap-3">
                <Button variant="outline" size="sm" onClick={() => navigate("/enroll")}>
                  <Users className="w-4 h-4 mr-2" />
                  Join Session
                </Button>
                <Button size="sm" onClick={() => navigate("/teacher/dashboard")}>
                  <Plus className="w-4 h-4 mr-2" />
                  New Session
                </Button>
              </div>
            )}
          </div>
          {loading ? (
            <div className="h-[400px] flex items-center justify-center">
              <p className="text-muted-foreground">Loading your library...</p>
            </div>
          ) : libraryCards.length > 0 ? (
            <FeaturedCarousel cards={libraryCards} />
          ) : (
            <div className="py-12 text-center border border-dashed border-border rounded-xl">
              <h3 className="text-lg font-medium mb-2">Your library is empty</h3>
              <p className="text-muted-foreground mb-6">Join an existing session or start a new one to get studying.</p>
              <div className="flex justify-center gap-4">
                <Button onClick={() => navigate("/enroll")} variant="outline">
                  <Users className="w-4 h-4 mr-2" />
                  Join Session
                </Button>
                <Button onClick={() => navigate("/teacher/dashboard")}>
                  <Plus className="w-4 h-4 mr-2" />
                  New Session
                </Button>
              </div>
            </div>
          )}
        </motion.div>
       
        <motion.footer className="border-t border-border/40 py-12 mt-16" variants={itemVariants}>
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              &copy; 2025 Padh.ai. All rights reserved.
            </p>
            <div className="flex gap-6 text-sm text-muted-foreground">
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
