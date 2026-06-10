import { motion } from "motion/react";
import { Sparkles, ArrowRight, RefreshCw, Brain, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getRecommendations } from "@/lib/data";
import { useLocation } from "wouter";

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

export function IntelligentRouting() {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (user?.id) {
      getRecommendations(user.id).then(data => {
        setRecommendations(data || []);
        setLoading(false);
      }).catch(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user]);

  if (!loading && recommendations.length === 0) {
    return (
      <section className="flex flex-col gap-6">
        <div className="flex items-center gap-3 border-b border-border pb-4">
          <Sparkles className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-headline font-semibold text-foreground tracking-wide">AI Recommendations</h3>
        </div>
        <div className="bg-card border border-dashed border-border p-12 rounded-xl flex flex-col items-center justify-center text-center">
          <Inbox className="w-12 h-12 text-muted-foreground/20 mb-4" />
          <h4 className="text-lg font-headline font-bold text-foreground mb-2">Nothing to recommend yet</h4>
          <p className="text-muted-foreground text-sm max-w-xs font-body">
            Upload some documents or join a session to start getting personalized study recommendations.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <Sparkles className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-headline font-semibold text-foreground tracking-wide">AI Recommendations</h3>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {recommendations.map((rec, idx) => (
          <motion.div 
            key={rec.id || idx}
            variants={itemVariants}
            className={cn(
              "p-8 relative overflow-hidden group rounded-xl",
              idx === 0 ? "bg-primary/5 border border-primary/20" : "bg-card border border-border"
            )}
          >
            {idx === 0 && (
              <div className="absolute -right-4 -bottom-4 opacity-[0.03] pointer-events-none transition-transform duration-500 group-hover:scale-110">
                <Brain className="w-40 h-40" />
              </div>
            )}
            <div className="relative z-10 flex flex-col h-full justify-between">
              <div>
                <Badge className={cn("mb-6 uppercase text-[9px] font-black tracking-[0.2em] font-headline", 
                  idx === 0 ? "bg-primary text-white border-0" : "variant-outline border-border text-muted-foreground")}>
                  {rec.badge || "Recommended"}
                </Badge>
                <h4 className="text-2xl font-headline font-bold text-foreground leading-tight mb-4 tracking-tight">{rec.title}</h4>
                <p className="text-muted-foreground text-sm max-w-md mb-8 leading-relaxed font-body">
                  {rec.description}
                </p>
              </div>
              <Button 
                onClick={() => setLocation(rec.href)}
                variant={idx === 0 ? "default" : "outline"} 
                className="w-fit uppercase text-[10px] font-black tracking-widest px-6 font-headline"
              >
                {rec.actionLabel || "Start Learning"} <ArrowRight className="ml-2 w-3.5 h-3.5" />
              </Button>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}


function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
