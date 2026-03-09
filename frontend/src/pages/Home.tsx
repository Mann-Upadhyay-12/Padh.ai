import { useState, useEffect } from "react";
import { HeroSection } from "@/components/home/HeroSection";
import { FeaturedCarousel } from "@/components/home/FeaturedCarousel";
import { getUserCourses, type Course, type ContentCard as ContentCardType } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Plus, Users } from "lucide-react";
import { useLocation } from "wouter";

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
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8">
        <div className="flex justify-end pt-4 gap-3">
          <Button variant="outline" size="sm" onClick={() => navigate("/enroll")}>
            <Users className="w-4 h-4 mr-2" />
            Join Session
          </Button>
          <Button size="sm" onClick={() => navigate("/teacher/dashboard")}>
            <Plus className="w-4 h-4 mr-2" />
            New Session/Course
          </Button>
        </div>

        <HeroSection />
       
        <div className="pb-12">
          {loading ? (
            <div className="h-[400px] flex items-center justify-center">
              <p className="text-muted-foreground">Loading your library...</p>
            </div>
          ) : libraryCards.length > 0 ? (
            <FeaturedCarousel cards={libraryCards} />
          ) : (
            <div className="py-12 text-center border-2 border-dashed border-border rounded-xl">
              <h3 className="text-lg font-medium mb-2">Your library is empty</h3>
              <p className="text-muted-foreground mb-6">Upload a document or create a course to get started.</p>
              <Button onClick={() => navigate("/mode/focus")}>
                <Plus className="w-4 h-4 mr-2" />
                New Course
              </Button>
            </div>
          )}
        </div>
       
        <footer className="border-t border-border/40 py-12 mt-16">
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
        </footer>
      </div>
    </div>
  );
}
