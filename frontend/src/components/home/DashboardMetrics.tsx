import { motion } from "motion/react";
import { Flame, Clock, CheckCircle2, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { getUserStats } from "@/lib/data";
import { useAuth } from "@/hooks/use-auth";

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

interface MetricCardProps {
  label: string;
  value: string | number;
  unit: string;
  icon: React.ElementType;
  iconColor: string;
  trend?: string;
}

function MetricCard({ label, value, unit, icon: Icon, iconColor, trend }: MetricCardProps) {
  return (
    <motion.div 
      variants={itemVariants}
      className="bg-card border border-border p-6 relative overflow-hidden"
    >
      <div className="flex items-center justify-between mb-6">
        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">{label}</span>
        <Icon className={cn("w-5 h-5", iconColor)} />
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-5xl font-black tracking-tighter text-foreground">{value}</span>
        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{unit}</span>
      </div>
      {trend && (
        <div className="mt-4 flex items-center gap-1.5 text-[10px] font-bold text-success">
          <TrendingUp className="w-3 h-3" />
          <span>{trend}</span>
        </div>
      )}
    </motion.div>
  );
}

export function DashboardMetrics() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    streak: 0,
    studyTime: 0,
    modulesMastered: 0
  });

  useEffect(() => {
    if (user?.id) {
      getUserStats(user.id).then(setStats);
    }
  }, [user]);

  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-3xl font-headline font-bold text-foreground tracking-tight">Overview</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard 
          label="Learning Streak" 
          value={stats.streak} 
          unit="Days" 
          icon={Flame} 
          iconColor="text-warning"
        />
        <MetricCard 
          label="Total Study Time" 
          value={stats.studyTime} 
          unit="Hours" 
          icon={Clock} 
          iconColor="text-info"
        />
        <MetricCard 
          label="Modules Mastered" 
          value={stats.modulesMastered} 
          unit="Modules" 
          icon={CheckCircle2} 
          iconColor="text-success"
        />
      </div>
    </section>
  );
}
