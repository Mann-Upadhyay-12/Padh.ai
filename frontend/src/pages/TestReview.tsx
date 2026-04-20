import { useState } from 'react';
import { ArrowLeft, CheckCircle2, XCircle, Trophy, Clock } from 'lucide-react';

const mockTests = [
  { id: 1, name: 'Chapter 1: Introduction', score: 95, totalQuestions: 20, date: '2 days ago' },
  { id: 2, name: 'Chapter 2: Wave Mechanics', score: 87, totalQuestions: 25, date: '5 days ago' },
  { id: 3, name: 'Chapter 3: Quantum States', score: 78, totalQuestions: 30, date: '1 week ago' },
  { id: 4, name: 'Midterm Practice', score: 92, totalQuestions: 50, date: '2 weeks ago' },
];

const mockQuestions = [
  {
    id: 1,
    question: 'What is the Heisenberg Uncertainty Principle?',
    userAnswer: 'A principle stating you cannot simultaneously measure position and momentum with precision',
    correctAnswer: 'A principle stating you cannot simultaneously measure position and momentum with precision',
    isCorrect: true,
  },
  {
    id: 2,
    question: 'Define superposition in quantum mechanics.',
    userAnswer: 'A quantum system can exist in multiple states',
    correctAnswer: 'A quantum system can exist in multiple states simultaneously until measured',
    isCorrect: false,
  },
  {
    id: 3,
    question: 'What experiment demonstrated wave-particle duality?',
    userAnswer: 'Double-slit experiment',
    correctAnswer: 'Double-slit experiment',
    isCorrect: true,
  },
];

export default function MinimalTestReviews() {
  const [selectedTest, setSelectedTest] = useState<number | null>(null);
  const [view, setView] = useState<'tests' | 'course'>('tests');

  if (view === 'course') {
    return (
      <div className="w-full pb-10">
        <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-8">
          <button
            onClick={() => setView('tests')}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Reviews
          </button>
          <h1 className="heading-1 mb-3">Course Review</h1>
          <p className="text-muted-foreground">Comprehensive overview of all assessment results.</p>
        </div>
      </div>
    );
  }

  const currentTest = mockTests.find(t => t.id === selectedTest);

  // Test List View
  if (!selectedTest) {
    return (
      <div className="w-full pb-10">
        <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-8">
          <h1 className="heading-1 mb-8">Test Reviews</h1>

          {/* Test List */}
          <div className="space-y-4">
            {mockTests.map((test) => (
              <div
                key={test.id}
                onClick={() => setSelectedTest(test.id)}
                className="flex items-center justify-between p-4 bg-card border border-border rounded-lg hover:border-primary/50 transition-colors cursor-pointer shadow-none"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <h3 className="font-bold text-base group-hover:text-primary transition-colors">{test.name}</h3>
                    <Badge variant="outline" className={cn("text-[10px] font-black uppercase", test.score >= 80 ? 'text-success border-success/30 bg-success/5' : 'text-warning border-warning/30 bg-warning/5')}>
                      {test.score}%
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-[10px] uppercase font-black tracking-widest text-muted-foreground/60">
                    <span>{test.totalQuestions} questions</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {test.date}
                    </span>
                  </div>
                </div>
                {test.score >= 90 && (
                  <Trophy className="w-5 h-5 text-yellow-500 ml-4" />
                )}
                <ChevronRight className="w-4 h-4 text-muted-foreground ml-4" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Test Detail View
  return (
    <div className="w-full pb-10">
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-8">
        <button
          onClick={() => setSelectedTest(null)}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to All Reviews
        </button>

        <h1 className="heading-1 mb-8">{currentTest?.name}</h1>

        {/* Score */}
        <div className="text-center mb-12 p-8 bg-muted border border-border rounded-xl max-w-2xl mx-auto shadow-none">
          <div className="text-6xl font-black mb-2 text-success">{currentTest?.score}%</div>
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
            {currentTest && Math.round((currentTest.score / 100) * currentTest.totalQuestions)} / {currentTest?.totalQuestions} correct
          </p>
        </div>

        {/* Questions */}
        <div className="space-y-4 max-w-4xl mx-auto">
          {mockQuestions.map((q) => (
            <div key={q.id} className="p-6 bg-card border border-border rounded-lg shadow-none">
              <div className="flex items-start gap-4 mb-4">
                {q.isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <h3 className="font-bold text-base mb-4 leading-snug">{q.question}</h3>
                  
                  <div className="space-y-3">
                    <div className="p-3 rounded-md bg-muted/50 border border-border/50">
                      <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block mb-1">Your answer</span>
                      <span className={cn("text-sm font-medium", q.isCorrect ? 'text-foreground' : 'text-destructive')}>
                        {q.userAnswer}
                      </span>
                    </div>
                    
                    {!q.isCorrect && (
                      <div className="p-3 rounded-md bg-success/5 border border-success/10">
                        <span className="text-[10px] font-black uppercase tracking-widest text-success/70 block mb-1">Correct answer</span>
                        <span className="text-sm font-bold text-success">{q.correctAnswer}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}