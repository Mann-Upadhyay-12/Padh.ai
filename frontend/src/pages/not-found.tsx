import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Home, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md border-border/50 shadow-xl animate-scale-in">
        <CardContent className="pt-6">
          <div className="text-center">
            {/* Icon */}
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-destructive/10 mb-6">
              <AlertCircle className="h-8 w-8 text-destructive" />
            </div>
           
            {/* Title */}
            <h1 className="text-4xl font-bold text-foreground mb-2">
              404
            </h1>
            <h2 className="text-xl font-semibold text-foreground mb-4">
              Page Not Found
            </h2>
           
            {/* Description */}
            <p className="text-muted-foreground mb-8">
              The page you're looking for doesn't exist or has been moved.
            </p>
           
            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                variant="default"
                className="gap-2 bg-primary hover:bg-primary/90"
                onClick={() => window.location.href = '/'}
              >
                <Home className="h-4 w-4" />
                Go Home
              </Button>
             
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => window.history.back()}
              >
                <ArrowLeft className="h-4 w-4" />
                Go Back
              </Button>
            </div>
           
            {/* Additional Help */}
            <div className="mt-8 pt-8 border-t border-border/50">
              <p className="text-xs text-muted-foreground">
                Need help? <a href="/support" className="text-primary hover:underline">Contact Support</a>
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}