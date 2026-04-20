import { motion } from "motion/react";
import { Sparkles, ArrowRight, RefreshCw, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

export function IntelligentRouting() {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <Sparkles className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-headline font-semibold text-foreground tracking-wide">AI Recommendations</h3>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recommendation Card 1 */}
        <motion.div 
          variants={itemVariants}
          className="bg-primary/5 border border-primary/20 p-8 relative overflow-hidden group rounded-xl"
        >
          <div className="absolute -right-4 -bottom-4 opacity-[0.03] pointer-events-none transition-transform duration-500 group-hover:scale-110">
            <Brain className="w-40 h-40" />
          </div>
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div>
              <Badge className="bg-primary text-white border-0 mb-6 uppercase text-[9px] font-black tracking-[0.2em] font-headline">Recommended Next</Badge>
              <h4 className="text-2xl font-headline font-bold text-foreground leading-tight mb-4 tracking-tight">Quantum Mechanics</h4>
              <p className="text-muted-foreground text-sm max-w-md mb-8 leading-relaxed font-body">
                Ready for the next step? This module covers the core principles of wave-particle duality.
              </p>
            </div>
            <Button className="w-fit btn-primary uppercase text-[10px] font-black tracking-widest px-6 font-headline">
              Start Learning <ArrowRight className="ml-2 w-3.5 h-3.5" />
            </Button>
          </div>
        </motion.div>

        {/* Recommendation Card 2 */}
        <motion.div 
          variants={itemVariants}
          className="bg-card border border-border p-8 relative overflow-hidden rounded-xl"
        >
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div>
              <Badge variant="outline" className="border-border text-muted-foreground mb-6 uppercase text-[9px] font-black tracking-[0.2em] font-headline">Time to Review</Badge>
              <h4 className="text-2xl font-headline font-bold text-foreground leading-tight mb-4 tracking-tight">Linear Algebra</h4>
              <p className="text-muted-foreground text-sm max-w-md mb-8 leading-relaxed font-body">
                It's been a while since you practiced matrix multiplication. A quick review will help keep your skills sharp.
              </p>
            </div>
            <Button variant="outline" className="w-fit uppercase text-[10px] font-black tracking-widest px-6 font-headline">
              Review Now <RefreshCw className="ml-2 w-3.5 h-3.5" />
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
