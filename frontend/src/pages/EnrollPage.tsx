import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { enrollInSession } from "@/lib/data";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { GraduationCap } from "lucide-react";

export default function EnrollPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !code) return;
    
    setLoading(true);
    try {
      await enrollInSession(user.id, code);
      toast({ title: "Successfully Enrolled", description: "You have joined the batch." });
      navigate("/library");
    } catch (error: any) {
      toast({ 
        title: "Enrollment Failed", 
        description: error.message || "Please check your code and try again.", 
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] bg-background p-4">
      <Card className="w-full max-w-md border-2 border-primary/20 shadow-xl">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <GraduationCap className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="heading-2">Enroll in a Batch</CardTitle>
          <CardDescription>Enter the session code provided by your teacher to join.</CardDescription>
        </CardHeader>
        <form onSubmit={handleEnroll}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="code" className="sr-only">Session Code</Label>
              <Input 
                id="code" 
                value={code} 
                onChange={(e) => setCode(e.target.value.toUpperCase())} 
                placeholder="e.g. ABC12345"
                className="text-center text-2xl font-mono tracking-widest h-14"
                maxLength={8}
                required 
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full h-12 text-lg" disabled={loading || code.length < 4}>
              {loading ? "Enrolling..." : "Join Batch"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
