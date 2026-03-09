import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  ArrowLeft, 
  BookOpen, 
  HelpCircle, 
  Mail, 
  MessageCircle,
  Video,
  FileText,
  GraduationCap,
  Users,
  BarChart,
  Layout
} from 'lucide-react';
import { useLocation } from 'wouter';
import { 
  Breadcrumb, 
  BreadcrumbItem, 
  BreadcrumbLink, 
  BreadcrumbList, 
  BreadcrumbSeparator 
} from '@/components/ui/breadcrumb';
import { useAuth } from '@/hooks/use-auth';

export default function Support() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const role = user?.role || 'student';

  const studentCategories = [
    {
      title: "Getting Started",
      description: "Learn how to upload your study materials and start learning with AI.",
      icon: <BookOpen className="w-6 h-6 text-primary" />,
      link: "#"
    },
    {
      title: "Study Modes",
      description: "Master Focus, Revise, and Test modes to maximize your learning.",
      icon: <Layout className="w-6 h-6 text-primary" />,
      link: "#"
    },
    {
      title: "AI Features",
      description: "How to use Mind Maps, Flashcards, and AI Quizzes effectively.",
      icon: <FileText className="w-6 h-6 text-primary" />,
      link: "#"
    },
    {
      title: "Student FAQs",
      description: "Answers to common questions about study sessions and progress tracking.",
      icon: <HelpCircle className="w-6 h-6 text-primary" />,
      link: "#"
    }
  ];

  const teacherCategories = [
    {
      title: "Class Management",
      description: "Learn how to create classes and invite your students.",
      icon: <Users className="w-6 h-6 text-primary" />,
      link: "#"
    },
    {
      title: "Content Creation",
      description: "How to prepare and distribute course materials to your classes.",
      icon: <GraduationCap className="w-6 h-6 text-primary" />,
      link: "#"
    },
    {
      title: "Analytics Guide",
      description: "Understanding student progress and performance metrics.",
      icon: <BarChart className="w-6 h-6 text-primary" />,
      link: "#"
    },
    {
      title: "Teacher FAQs",
      description: "Common questions about assessment tools and class administration.",
      icon: <HelpCircle className="w-6 h-6 text-primary" />,
      link: "#"
    }
  ];

  const supportCategories = role === 'teacher' ? teacherCategories : studentCategories;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-7xl mx-auto px-8 py-4">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink 
                  onClick={() => navigate('/')}
                  className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Home
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink className="text-primary font-medium">
                  {role === 'teacher' ? 'Teacher Support' : 'Student Support'}
                </BreadcrumbLink>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </div>

      {/* Hero Section */}
      <div className="max-w-4xl mx-auto px-8 py-12">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            {role === 'teacher' ? 'Welcome, Educator' : 'How can we help?'}
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            {role === 'teacher' 
              ? 'Find resources to help you manage your classes and support your students better.' 
              : 'Everything you need to know about Padh.ai. Master your study routine with our help.'}
          </p>
        </div>

        {/* Support Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
          {supportCategories.map((category, index) => (
            <Card key={index} className="hover:shadow-md transition-shadow cursor-pointer border-border/50">
              <CardHeader className="flex flex-row items-center gap-4">
                <div className="p-2 rounded-lg bg-primary/10">
                  {category.icon}
                </div>
                <CardTitle className="text-xl">{category.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{category.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Contact Section */}
        <div className="bg-card border border-border rounded-xl p-8">
          <h2 className="text-2xl font-semibold mb-6 text-center">Still need help?</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-full bg-primary/10">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-medium text-lg mb-1">Email Support</h3>
                <p className="text-muted-foreground mb-2">Response within 24 hours</p>
                <a href="mailto:support@padh.ai" className="text-primary hover:underline">support@padh.ai</a>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-full bg-primary/10">
                <MessageCircle className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-medium text-lg mb-1">Live Chat</h3>
                <p className="text-muted-foreground mb-2">Available Mon-Fri, 9am-5pm</p>
                <button className="text-primary hover:underline">Start a conversation</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
