import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  ArrowLeft,
  User,
  Bell,
  Shield,
  Palette,
  Save,
  School,
  Briefcase,
  Sparkles,
  Brain,
  MessageSquare,
  FileText,
  ListFilter
} from 'lucide-react';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/hooks/use-auth';

export default function Settings() {
  const [, navigate] = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);

  const [settings, setSettings] = useState({
    firstName: '',
    lastName: '',
    email: '',
    collegeId: '',
    role: '',
    notifications: {
      email: true,
      push: false,
      studyReminders: true
    },
    privacy: {
      publicProfile: false,
      shareProgress: true
    },
    aiPreferences: {
      detailLevel: 'a', 
      tone: 'f',       
      includeImages: true,
      includeFlashcards: true,
      includeMindMaps: true,
      defaultQuestionCount: 5,
      preferredDifficulty: 0.7
    }
  });

  useEffect(() => {
    if (user) {
      
      
      const savedAiPrefs = localStorage.getItem(`ai_prefs_${user.id}`);
      const parsedAiPrefs = savedAiPrefs ? JSON.parse(savedAiPrefs) : null;

      setSettings(prev => ({
        ...prev,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        collegeId: user.collegeId || '',
        role: user.role,
        aiPreferences: parsedAiPrefs || prev.aiPreferences
      }));
    }
  }, [user]);

  const handleSave = () => {
    setSaved(true);
    if (user) {
      localStorage.setItem(`ai_prefs_${user.id}`, JSON.stringify(settings.aiPreferences));
    }
    setTimeout(() => setSaved(false), 2000);
    console.log('Settings saved:', settings);
  };

  return (
    <div className="w-full pb-10">
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="heading-1 mb-2">Settings</h1>
          <p className="body text-muted-foreground">Manage your account and preferences</p>
        </div>

        <div className="max-w-4xl space-y-6">
          {}
          <Card>
            <CardHeader>
              <h2 className="heading-3 flex items-center gap-2">
                <User className="w-5 h-5 text-primary" />
                Profile
              </h2>
              <p className="small text-muted-foreground">Update your personal information</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    value={settings.firstName}
                    onChange={(e) => setSettings({...settings, firstName: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    value={settings.lastName}
                    onChange={(e) => setSettings({...settings, lastName: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={settings.email}
                  disabled
                  className="bg-muted/50"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="role" className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4" /> Role
                  </Label>
                  <Input
                    id="role"
                    value={settings.role}
                    disabled
                    className="bg-muted/50 capitalize"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="collegeId" className="flex items-center gap-2">
                    <School className="w-4 h-4" /> College ID
                  </Label>
                  <Input
                    id="collegeId"
                    value={settings.collegeId}
                    onChange={(e) => setSettings({...settings, collegeId: e.target.value})}
                    placeholder="Enter your College ID"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {}
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <h2 className="heading-3 flex items-center gap-2 text-primary">
                <Sparkles className="w-5 h-5" />
                AI Study Preferences
              </h2>
              <p className="small text-muted-foreground">Customize how the AI assistant helps you learn</p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-sm font-black uppercase tracking-widest text-foreground flex items-center gap-2">
                  <FileText className="w-4 h-4" /> Note Generation
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="detailLevel">Detail Level</Label>
                    <Select 
                      value={settings.aiPreferences.detailLevel} 
                      onValueChange={(v) => setSettings({...settings, aiPreferences: {...settings.aiPreferences, detailLevel: v}})}
                    >
                      <SelectTrigger id="detailLevel">
                        <SelectValue placeholder="Select detail level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="m">Minimal (Quick Overview)</SelectItem>
                        <SelectItem value="a">Average (Comprehensive)</SelectItem>
                        <SelectItem value="b">Maximal (Deep Dive)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tone">Tone</Label>
                    <Select 
                      value={settings.aiPreferences.tone} 
                      onValueChange={(v) => setSettings({...settings, aiPreferences: {...settings.aiPreferences, tone: v}})}
                    >
                      <SelectTrigger id="tone">
                        <SelectValue placeholder="Select tone" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="f">Formal (Academic)</SelectItem>
                        <SelectItem value="n">Informal (Friendly Tutor)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-background">
                    <Label className="text-xs font-bold">Images/Diagrams</Label>
                    <Switch 
                      checked={settings.aiPreferences.includeImages}
                      onCheckedChange={(c) => setSettings({...settings, aiPreferences: {...settings.aiPreferences, includeImages: c}})}
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-background">
                    <Label className="text-xs font-bold">Flashcards</Label>
                    <Switch 
                      checked={settings.aiPreferences.includeFlashcards}
                      onCheckedChange={(c) => setSettings({...settings, aiPreferences: {...settings.aiPreferences, includeFlashcards: c}})}
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-background">
                    <Label className="text-xs font-bold">Mind Maps</Label>
                    <Switch 
                      checked={settings.aiPreferences.includeMindMaps}
                      onCheckedChange={(c) => setSettings({...settings, aiPreferences: {...settings.aiPreferences, includeMindMaps: c}})}
                    />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="text-sm font-black uppercase tracking-widest text-foreground flex items-center gap-2">
                  <Brain className="w-4 h-4" /> Question Generation
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <Label>Questions per Quiz</Label>
                      <span className="text-xs font-black text-primary">{settings.aiPreferences.defaultQuestionCount}</span>
                    </div>
                    <Slider 
                      value={[settings.aiPreferences.defaultQuestionCount]} 
                      min={1} 
                      max={20} 
                      step={1}
                      onValueChange={([v]) => setSettings({...settings, aiPreferences: {...settings.aiPreferences, defaultQuestionCount: v}})}
                    />
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <Label>Target Difficulty</Label>
                      <span className="text-xs font-black text-primary">{Math.round(settings.aiPreferences.preferredDifficulty * 100)}%</span>
                    </div>
                    <Slider 
                      value={[settings.aiPreferences.preferredDifficulty * 100]} 
                      min={0} 
                      max={100} 
                      step={5}
                      onValueChange={([v]) => setSettings({...settings, aiPreferences: {...settings.aiPreferences, preferredDifficulty: v / 100}})}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {}
          <Card>
            <CardHeader>
              <h2 className="heading-3 flex items-center gap-2">
                <Palette className="w-5 h-5 text-primary" />
                Appearance
              </h2>
              <p className="small text-muted-foreground">Customize how Padh.ai looks</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Dark Mode</Label>
                  <p className="text-sm text-muted-foreground">
                    Switch between light and dark themes
                  </p>
                </div>
                <Switch
                  checked={theme === 'dark'}
                  onCheckedChange={toggleTheme}
                />
              </div>
            </CardContent>
          </Card>

          {}
          <Card>
            <CardHeader>
              <h2 className="heading-3 flex items-center gap-2">
                <Bell className="w-5 h-5 text-primary" />
                Notifications
              </h2>
              <p className="small text-muted-foreground">Manage your notification preferences</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive updates via email
                  </p>
                </div>
                <Switch
                  checked={settings.notifications.email}
                  onCheckedChange={(checked) => 
                    setSettings({
                      ...settings,
                      notifications: {...settings.notifications, email: checked}
                    })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Study Reminders</Label>
                  <p className="text-sm text-muted-foreground">
                    Get reminded to study regularly
                  </p>
                </div>
                <Switch
                  checked={settings.notifications.studyReminders}
                  onCheckedChange={(checked) => 
                    setSettings({
                      ...settings,
                      notifications: {...settings.notifications, studyReminders: checked}
                    })
                  }
                />
              </div>
            </CardContent>
          </Card>

          {}
          <Card>
            <CardHeader>
              <h2 className="heading-3 flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                Privacy
              </h2>
              <p className="small text-muted-foreground">Control your privacy settings</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Public Profile</Label>
                  <p className="text-sm text-muted-foreground">
                    Make your profile visible to others
                  </p>
                </div>
                <Switch
                  checked={settings.privacy.publicProfile}
                  onCheckedChange={(checked) => 
                    setSettings({
                      ...settings,
                      privacy: {...settings.privacy, publicProfile: checked}
                    })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label>Share Progress</Label>
                  <p className="text-sm text-muted-foreground">
                    Allow others to see your learning progress
                  </p>
                </div>
                <Switch
                  checked={settings.privacy.shareProgress}
                  onCheckedChange={(checked) => 
                    setSettings({
                      ...settings,
                      privacy: {...settings.privacy, shareProgress: checked}
                    })
                  }
                />
              </div>
            </CardContent>
          </Card>

          {}
          <div className="flex justify-end">
            <Button onClick={handleSave} size="lg">
              <Save className="w-4 h-4 mr-2" />
              {saved ? 'Saved!' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
