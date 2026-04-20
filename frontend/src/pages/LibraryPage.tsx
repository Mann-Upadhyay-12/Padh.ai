import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { FileText, Plus, Search, Grid, List, MoreHorizontal, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContentCard } from "@/components/home/ContentCard";
import type { ContentCard as ContentCardType, Course } from "@/lib/data";
import { getUserCourses } from "@/lib/data";

import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from '@/components/ui/breadcrumb';

export default function LibraryPage() {
  const [, navigate] = useLocation();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getUserCourses().then((data) => {
      setCourses(data);
      setLoading(false);
    });
  }, []);

  // Convert courses to ContentCard format for grid/list view
  const documentsAsCards: ContentCardType[] = courses.map((course, idx) => ({
    id: course.id,
    title: course.name,
    description: course.description || "Course",
    image: `https://images.unsplash.com/photo-${[
      "1501504905252-473c47e087f8",
      "1532012197267-da84d127e765",
      "1456513080510-7bf3a84b82f8",
      "1513542789411-b6a5d4f31634",
      "1516321318423-f06f85e504b3"
    ][idx % 5]}?w=800&auto=format&fit=crop`,
    category: "Course",
    progress: course.progress,
    href: `/@me/content/${course.name}/overview`, // Using course name as slug for now
  }));

  const filteredCards = documentsAsCards.filter((card) =>
    card.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full pb-10">
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="heading-1">My Courses</h1>
            <p className="small text-muted-foreground">{courses.length} items</p>
          </div>
          {courses.length > 0 && (
            <Button onClick={() => navigate("/teacher/dashboard")}>
              <Plus className="h-4 w-4 mr-2" />
              New Session
            </Button>
          )}
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search courses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-background border border-border rounded-lg focus:outline-none focus:ring-1 focus:ring-foreground"
            />
          </div>
          <div className="flex border border-border rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode("list")}
              className={`p-2 ${viewMode === "list" ? "bg-muted" : "hover:bg-muted/50"}`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode("grid")}
              className={`p-2 ${viewMode === "grid" ? "bg-muted" : "hover:bg-muted/50"}`}
            >
              <Grid className="h-4 w-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">Loading...</div>
        ) : viewMode === "list" ? (
          <div className="border border-border rounded-lg overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">Name</th>
                  <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">Topics</th>
                  <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">Progress</th>
                  <th className="w-10"></th>
                </tr>
              </thead>
              <tbody>
                {filteredCards.map((card) => (
                  <tr
                    key={card.id}
                    onClick={() => navigate(card.href)}
                    className="border-b border-border last:border-0 hover:bg-muted/30 cursor-pointer"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{card.title}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-sm text-muted-foreground">
                        {courses.find(c => c.id === card.id)?.topics?.length || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-foreground rounded-full"
                            style={{ width: `${card.progress}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">{card.progress}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                        className="p-1 hover:bg-muted rounded"
                      >
                        <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredCards.map((card) => (
              <ContentCard key={card.id} card={card} />
            ))}
          </div>
        )}

        {!loading && filteredCards.length === 0 && (
          <div className="py-12 text-center border border-dashed border-border rounded-xl mt-6">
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
      </div>
    </div>
  );
}