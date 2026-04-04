import { useState } from 'react';
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student'
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { login, signup } = useAuth();
  const [, setLocation] = useLocation();

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!isLogin && !formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (formData.email !== "user" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.email !== "user" && formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    if (isLogin) {
      const result = await login(formData.email, formData.password);
      if (result.success) {
        setLocation('/');
      } else {
        setErrors({ email: result.error || 'Invalid credentials' });
      }
    } else {
      const nameParts = formData.name.split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || 'User';
      const result = await signup(firstName, lastName, formData.email, formData.password, formData.role);
      if (result.success) {
        setLocation('/');
      } else {
        setErrors({ email: result.error || 'Registration failed' });
      }
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setErrors({});
    setFormData({ name: '', email: '', password: '', role: 'student' });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <div 
              className="w-12 h-12 rounded flex items-center justify-center bg-primary transition-transform hover:scale-95" 
            >
              <span className="text-primary-foreground font-bold text-2xl tracking-tighter">P</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tighter">Padh.ai</h1>
          </div>
          <p className="text-muted-foreground text-sm font-medium">
            {isLogin ? 'Login to continue' : 'Create your account'}
          </p>
        </div>

        <div className="border border-border/50 rounded-lg bg-card p-8">
          <div className="space-y-5">
            {!isLogin && (
              <div>
                <label className="block text-sm font-medium mb-2">Name</label>
                <Input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Enter your name"
                  className={errors.name ? 'border-destructive' : ''}
                  data-testid="input-name"
                />
                {errors.name && (
                  <p className="text-destructive text-xs mt-1 font-medium" data-testid="error-name">
                    {errors.name}
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-2">Email</label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Enter your email"
                className={errors.email ? 'border-destructive' : ''}
                data-testid="input-email"
              />
              {errors.email && (
                <p className="text-destructive text-xs mt-1 font-medium" data-testid="error-email">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Password</label>
              <Input
                type="password"
                value={formData.password}
                onChange={(e) => handleChange('password', e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Enter your password"
                className={errors.password ? 'border-destructive' : ''}
                data-testid="input-password"
              />
              {errors.password && (
                <p className="text-destructive text-xs mt-1 font-medium" data-testid="error-password">
                  {errors.password}
                </p>
              )}
            </div>

            {!isLogin && (
              <div className="space-y-3">
                <label className="block text-sm font-medium">I am a:</label>
                <RadioGroup 
                  defaultValue="student" 
                  value={formData.role}
                  onValueChange={(value) => handleChange('role', value)}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="student" id="student" className="text-primary" />
                    <Label htmlFor="student" className="cursor-pointer">Student</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="teacher" id="teacher" className="text-primary" />
                    <Label htmlFor="teacher" className="cursor-pointer">Teacher</Label>
                  </div>
                </RadioGroup>
              </div>
            )}

            <Button
              onClick={handleSubmit}
              className="w-full btn-primary"
              data-testid="button-submit"
            >
              {isLogin ? 'Login' : 'Sign Up'}
            </Button>
          </div>

          <div className="mt-6 text-center">
            <button
              onClick={toggleMode}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              data-testid="button-toggle-mode"
            >
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <span className="font-semibold text-primary hover:text-primary/90 transition-colors">
                {isLogin ? 'Sign up' : 'Login'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}