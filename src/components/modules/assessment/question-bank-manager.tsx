'use client';

import React, { useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  BookOpen,
  Sparkles,
  Printer,
  CheckCircle2,
  PlusCircle,
  Eye,
  EyeOff,
  Download,
  SlidersHorizontal,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  BankQuestion,
  QuestionType,
  CognitiveLevel,
  GeneratedExamPaper,
  PaperSetCode,
  INITIAL_QUESTION_BANK,
  calculateCognitiveDistribution,
  generateExamPaperFromBlueprint,
  generateShuffledPaperSet,
  serializeAnswerKeyCsv,
  validateExamBlueprint,
} from '@/modules/assessment/question-bank';
import { addBankQuestionAction } from '@/modules/assessment/actions';

export function QuestionBankManager({
  initialQuestions = INITIAL_QUESTION_BANK,
}: {
  initialQuestions?: BankQuestion[];
}) {
  const [bank, setBank] = useState<BankQuestion[]>(initialQuestions);
  const [activeTab, setActiveTab] = useState<'bank' | 'blueprint' | 'generate' | 'newQuestion'>('bank');
  const [selectedType, setSelectedType] = useState<QuestionType | 'ALL'>('ALL');
  const [selectedCognitive, setSelectedCognitive] = useState<CognitiveLevel | 'ALL'>('ALL');
  const [showAnswerFor, setShowAnswerFor] = useState<Record<string, boolean>>({});
  const [generatedPaper, setGeneratedPaper] = useState<GeneratedExamPaper | null>(null);
  const [activeSetCode, setActiveSetCode] = useState<PaperSetCode>('A');
  const [showPaperAnswerKey, setShowPaperAnswerKey] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // Blueprint State
  const [easyPct, setEasyPct] = useState<number>(30);
  const [mediumPct, setMediumPct] = useState<number>(50);
  const [hardPct, setHardPct] = useState<number>(20);
  const [blueprintTitle, setBlueprintTitle] = useState(
    'CBSE All India Senior School Certificate Pre-Board Exam 2025-26'
  );
  const [chapterWeights, setChapterWeights] = useState<Array<{ chapter: string; pct: number }>>([
    { chapter: 'Calculus & Differential Equations', pct: 45 },
    { chapter: 'Algebra, Matrices & Determinants', pct: 35 },
    { chapter: 'Probability & Linear Programming', pct: 20 },
  ]);

  // New Question Form State
  const [newChapter, setNewChapter] = useState('Differential Equations');
  const [newType, setNewType] = useState<QuestionType>('SA');
  const [newCognitive, setNewCognitive] = useState<CognitiveLevel>('APPLYING');
  const [newMarks, setNewMarks] = useState<number>(3);
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newAnswerScheme, setNewAnswerScheme] = useState('');

  const distribution = calculateCognitiveDistribution(bank);
  const blueprintCheck = useMemo(
    () =>
      validateExamBlueprint({
        easyPct,
        mediumPct,
        hardPct,
        chapters: chapterWeights,
      }),
    [easyPct, mediumPct, hardPct, chapterWeights]
  );

  const activeSetPaper = useMemo(() => {
    if (!generatedPaper) return null;
    return generateShuffledPaperSet(generatedPaper, activeSetCode);
  }, [generatedPaper, activeSetCode]);

  const filteredQuestions = bank.filter((q) => {
    const matchesType = selectedType === 'ALL' || q.questionType === selectedType;
    const matchesCognitive = selectedCognitive === 'ALL' || q.cognitiveLevel === selectedCognitive;
    return matchesType && matchesCognitive;
  });

  const handleToggleAnswer = (id: string) => {
    setShowAnswerFor((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleGeneratePaper = () => {
    if (!blueprintCheck.reconciled) {
      toast.error(blueprintCheck.issues[0] || 'Blueprint percentages must sum to 100%.');
      setActiveTab('blueprint');
      return;
    }
    const paper = generateExamPaperFromBlueprint(
      bank,
      '041',
      12,
      blueprintTitle.trim() || 'CBSE All India Senior School Certificate Pre-Board Exam 2025-26'
    );
    setGeneratedPaper(paper);
    setActiveTab('generate');
    const msg = `Generated "${paper.title}" (Set ${activeSetCode}) with 5 CBSE sections.`;
    setFeedback(msg);
    toast.success(msg);
    setTimeout(() => setFeedback(null), 5000);
  };

  const handleExportAnswerKeyCsv = () => {
    if (!activeSetPaper) return;
    const csv = serializeAnswerKeyCsv(activeSetPaper, activeSetCode);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${activeSetPaper.securityDigest}_AnswerKey.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded Answer Key CSV for Set ${activeSetCode}`);
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestionText.trim() || !newAnswerScheme.trim()) return;

    startTransition(async () => {
      const res = await addBankQuestionAction({
        chapter: newChapter,
        questionType: newType,
        cognitiveLevel: newCognitive,
        questionText: newQuestionText,
        answerScheme: newAnswerScheme,
        marks: newMarks,
      });

      if (!res.success || !res.questions) {
        toast.error(res.error || 'Failed to add question to bank.');
        return;
      }

      setBank(res.questions);
      setNewQuestionText('');
      setNewAnswerScheme('');
      setActiveTab('bank');
      const msg = `Added ${newType} (${newMarks} marks) from chapter "${newChapter}" to CBSE Question Bank.`;
      setFeedback(msg);
      toast.success(msg);
      setTimeout(() => setFeedback(null), 5000);
    });
  };

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {feedback && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-sm flex items-center justify-between shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-xs text-emerald-600 hover:text-emerald-900 font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Cognitive Distribution Bar */}
      <Card className="border-slate-200 shadow-xs">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Bloom&apos;s Taxonomy Cognitive Distribution (CBSE Acad-05/2017)
              </span>
              <p className="text-xs text-slate-500 mt-0.5">
                Target: Remembering (15-20%), Understanding (25-30%), Applying (25-30%), Analyzing/Evaluating (20-25%)
              </p>
            </div>
            <Badge variant="outline" className="text-xs font-mono">
              Total {bank.length} Questions in Repository
            </Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-2.5 bg-blue-50/70 border border-blue-100 rounded-lg">
              <span className="text-[10px] uppercase font-bold text-blue-700 block">Remembering</span>
              <span className="text-lg font-bold font-mono text-blue-900">{distribution.REMEMBERING.percentage}%</span>
              <span className="text-[10px] text-blue-600 block">{distribution.REMEMBERING.marks} marks</span>
            </div>

            <div className="p-2.5 bg-emerald-50/70 border border-emerald-100 rounded-lg">
              <span className="text-[10px] uppercase font-bold text-emerald-700 block">Understanding</span>
              <span className="text-lg font-bold font-mono text-emerald-900">{distribution.UNDERSTANDING.percentage}%</span>
              <span className="text-[10px] text-emerald-600 block">{distribution.UNDERSTANDING.marks} marks</span>
            </div>

            <div className="p-2.5 bg-purple-50/70 border border-purple-100 rounded-lg">
              <span className="text-[10px] uppercase font-bold text-purple-700 block">Applying</span>
              <span className="text-lg font-bold font-mono text-purple-900">{distribution.APPLYING.percentage}%</span>
              <span className="text-[10px] text-purple-600 block">{distribution.APPLYING.marks} marks</span>
            </div>

            <div className="p-2.5 bg-amber-50/70 border border-amber-100 rounded-lg">
              <span className="text-[10px] uppercase font-bold text-amber-700 block">Analyzing / Evaluating</span>
              <span className="text-lg font-bold font-mono text-amber-900">{distribution.ANALYZING_EVALUATING.percentage}%</span>
              <span className="text-[10px] text-amber-600 block">{distribution.ANALYZING_EVALUATING.marks} marks</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={activeTab === 'bank' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('bank')}
            className="text-xs h-8 flex items-center gap-1.5"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Question Repository ({filteredQuestions.length})
          </Button>

          <Button
            variant={activeTab === 'blueprint' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('blueprint')}
            className="text-xs h-8 flex items-center gap-1.5"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Blueprint &amp; Weightage
          </Button>

          <Button
            variant={activeTab === 'generate' ? 'default' : 'outline'}
            size="sm"
            onClick={handleGeneratePaper}
            className="text-xs h-8 flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Auto-Generate CBSE Exam Paper
          </Button>

          <Button
            variant={activeTab === 'newQuestion' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('newQuestion')}
            className="text-xs h-8 flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            Add Question
          </Button>
        </div>

        {activeTab === 'bank' && (
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as QuestionType | 'ALL')}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
            >
              <option value="ALL">All Question Types</option>
              <option value="MCQ">MCQ (1 Mark)</option>
              <option value="ASSERTION_REASON">Assertion-Reason (1 Mark)</option>
              <option value="VSA">Very Short Answer (2 Marks)</option>
              <option value="SA">Short Answer (3 Marks)</option>
              <option value="LA">Long Answer (5 Marks)</option>
              <option value="CASE_BASED">Case-Based (4 Marks)</option>
            </select>

            <select
              value={selectedCognitive}
              onChange={(e) => setSelectedCognitive(e.target.value as CognitiveLevel | 'ALL')}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
            >
              <option value="ALL">All Cognitive Levels</option>
              <option value="REMEMBERING">Remembering</option>
              <option value="UNDERSTANDING">Understanding</option>
              <option value="APPLYING">Applying</option>
              <option value="ANALYZING_EVALUATING">Analyzing / Evaluating</option>
            </select>
          </div>
        )}
      </div>

      {/* TAB 1: QUESTION REPOSITORY */}
      {activeTab === 'bank' && (
        <div className="space-y-4">
          <div className="space-y-3">
            {filteredQuestions.map((q) => {
              const isOpen = showAnswerFor[q.id];

              return (
                <Card key={q.id} className="border-slate-200 hover:border-slate-300 transition-all">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge className="bg-slate-900 text-white font-mono text-[10px]">
                          {q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] font-mono text-slate-700 bg-slate-50">
                          {q.questionType.replace('_', ' ')}
                        </Badge>
                        <Badge
                          className={`text-[10px] ${
                            q.cognitiveLevel === 'REMEMBERING'
                              ? 'bg-blue-100 text-blue-800'
                              : q.cognitiveLevel === 'UNDERSTANDING'
                              ? 'bg-emerald-100 text-emerald-800'
                              : q.cognitiveLevel === 'APPLYING'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {q.cognitiveLevel.replace('_', ' ')}
                        </Badge>
                        <span className="text-xs text-slate-500 font-medium">Chapter: {q.chapter}</span>
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleAnswer(q.id)}
                        className="text-xs h-7 text-blue-600 hover:text-blue-700 flex items-center gap-1"
                      >
                        {isOpen ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                        {isOpen ? 'Hide Marking Scheme' : 'View Marking Scheme'}
                      </Button>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 pt-0 text-xs">
                    <p className="font-semibold text-slate-900 text-sm whitespace-pre-line leading-relaxed">
                      {q.questionText}
                    </p>

                    {q.options && q.options.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {q.options.map((opt, idx) => (
                          <div
                            key={idx}
                            className="p-2 bg-slate-50 rounded-md border border-slate-100 text-slate-700 font-sans"
                          >
                            <span className="font-bold mr-1">({String.fromCharCode(65 + idx)})</span> {opt}
                          </div>
                        ))}
                      </div>
                    )}

                    {isOpen && (
                      <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-100 text-emerald-900 space-y-1 text-xs animate-in fade-in duration-150">
                        <strong className="block text-emerald-800">Official CBSE Marking Scheme & Proof:</strong>
                        <p className="whitespace-pre-line leading-relaxed">{q.answerScheme}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: EXAM BLUEPRINT & WEIGHTAGE RECONCILIATION */}
      {activeTab === 'blueprint' && (
        <Card className="border-slate-200 shadow-xs">
          <CardHeader className="pb-3 border-b border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
                  CBSE Exam Blueprint &amp; Difficulty Reconciliation
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Configure Easy / Average / HOTS difficulty mix and chapter weightages; must reconcile to 100% before compilation.
                </CardDescription>
              </div>
              <Badge
                variant={blueprintCheck.reconciled ? 'success' : 'destructive'}
                className="text-xs gap-1"
              >
                {blueprintCheck.reconciled ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> 100% Reconciled
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" /> Reconciliation Error
                  </>
                )}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-5 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Examination Paper Title</label>
              <Input
                value={blueprintTitle}
                onChange={(e) => setBlueprintTitle(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                <label className="font-bold text-emerald-900 block">Easy / Recall (%)</label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={easyPct}
                  onChange={(e) => setEasyPct(Number(e.target.value) || 0)}
                  className="text-xs font-mono bg-white"
                />
              </div>
              <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-200 space-y-1.5">
                <label className="font-bold text-blue-900 block">Average / Application (%)</label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={mediumPct}
                  onChange={(e) => setMediumPct(Number(e.target.value) || 0)}
                  className="text-xs font-mono bg-white"
                />
              </div>
              <div className="p-3 rounded-lg bg-purple-50/70 border border-purple-200 space-y-1.5">
                <label className="font-bold text-purple-900 block">HOTS / Analytical (%)</label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={hardPct}
                  onChange={(e) => setHardPct(Number(e.target.value) || 0)}
                  className="text-xs font-mono bg-white"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">Chapter Weightage Distribution (%)</span>
                <span className="font-mono text-slate-600">
                  Sum: <strong>{blueprintCheck.chapterSum}%</strong>
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {chapterWeights.map((cw, idx) => (
                  <div key={cw.chapter} className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1.5">
                    <span className="font-semibold text-slate-800 block truncate">{cw.chapter}</span>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={cw.pct}
                      onChange={(e) => {
                        const nextPct = Number(e.target.value) || 0;
                        setChapterWeights((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, pct: nextPct } : item))
                        );
                      }}
                      className="text-xs font-mono bg-white"
                    />
                  </div>
                ))}
              </div>
            </div>

            {!blueprintCheck.reconciled && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 space-y-1">
                {blueprintCheck.issues.map((issue) => (
                  <p key={issue} className="font-medium">&bull; {issue}</p>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                size="sm"
                onClick={handleGeneratePaper}
                disabled={!blueprintCheck.reconciled}
                className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5" /> Compile Multi-Set Paper (Set A/B/C)
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 3: AUTO-GENERATED CBSE EXAM PAPER */}
      {activeTab === 'generate' && activeSetPaper && (
        <Card className="border-slate-300 shadow-md bg-white printable-document">
          <CardHeader className="text-center pb-4 border-b border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-2 border-b border-slate-100 no-print">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-600 mr-1">Variant Set:</span>
                {(['A', 'B', 'C'] as const).map((code) => (
                  <Button
                    key={code}
                    type="button"
                    size="sm"
                    variant={activeSetCode === code ? 'default' : 'outline'}
                    onClick={() => setActiveSetCode(code)}
                    className="h-7 px-2.5 text-xs font-mono"
                  >
                    Set {code}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowPaperAnswerKey((v) => !v)}
                  className="h-7 text-xs gap-1"
                >
                  {showPaperAnswerKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {showPaperAnswerKey ? 'Hide Invigilator Key' : 'Show Invigilator Key'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleExportAnswerKeyCsv}
                  className="h-7 text-xs gap-1"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-600" />
                  Answer Key CSV
                </Button>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <Badge variant="outline" className="text-[10px] uppercase font-mono tracking-wider">
                  CENTRAL BOARD OF SECONDARY EDUCATION
                </Badge>
                <Badge className="bg-slate-900 text-white text-[10px] font-mono gap-1">
                  <ShieldCheck className="h-3 w-3 text-emerald-400" />
                  SET {activeSetPaper.setCode} &bull; {activeSetPaper.securityDigest}
                </Badge>
              </div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                {activeSetPaper.title}
              </h2>
              <div className="flex items-center justify-center gap-4 text-xs font-semibold text-slate-700 pt-1 flex-wrap">
                <span>Subject: {activeSetPaper.subjectName} ({activeSetPaper.subjectCode})</span>
                <span>•</span>
                <span>Class: {activeSetPaper.grade}</span>
                <span>•</span>
                <span>Maximum Marks: {activeSetPaper.maxMarks}</span>
                <span>•</span>
                <span>Time Allowed: {activeSetPaper.durationMinutes / 60} Hours</span>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-6 space-y-6 text-xs">
            {/* General Instructions */}
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-700 space-y-1">
              <strong className="block text-slate-900 uppercase tracking-wide text-[11px]">
                General Instructions:
              </strong>
              <ol className="list-decimal pl-4 space-y-0.5 text-[11px]">
                {activeSetPaper.generalInstructions.map((inst, idx) => (
                  <li key={idx}>{inst}</li>
                ))}
              </ol>
            </div>

            {/* Sections */}
            {activeSetPaper.sections.map((sec, secIdx) => (
              <div key={secIdx} className="space-y-3 pt-3 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900">{sec.sectionName}</h3>
                  <Badge variant="secondary" className="font-mono text-[10px]">
                    Subtotal: {sec.subtotalMarks} Marks
                  </Badge>
                </div>
                <p className="text-slate-500 text-[11px] italic">{sec.description}</p>

                <div className="space-y-3 pl-2">
                  {sec.questions.map((q, qIdx) => (
                    <div key={q.id} className="space-y-1.5 border-b border-slate-100 pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          Q{qIdx + 1}. {q.questionText}
                        </span>
                        <span className="font-mono font-bold text-slate-700 shrink-0">
                          [{q.marks}]
                        </span>
                      </div>

                      {q.options && (
                        <div className="grid grid-cols-2 gap-2 pt-1 pl-4">
                          {q.options.map((opt, optIdx) => (
                            <span key={optIdx} className="text-slate-600">
                              ({String.fromCharCode(65 + optIdx)}) {opt}
                            </span>
                          ))}
                        </div>
                      )}

                      {showPaperAnswerKey && (
                        <div className="mt-1 p-2 rounded bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900">
                          <strong>Marking Scheme:</strong> {q.answerScheme}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <div className="pt-4 border-t border-slate-200 flex justify-end gap-2 no-print">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportAnswerKeyCsv}
                className="text-xs h-8 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-emerald-600" />
                Export Answer Key (CSV)
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  toast.success(`Opening print-ready Set ${activeSetPaper.setCode} CBSE Question Paper...`);
                  window.print();
                }}
                className="text-xs h-8 flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Set {activeSetPaper.setCode} Paper PDF
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 3: ADD NEW QUESTION */}
      {activeTab === 'newQuestion' && (
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-base text-slate-900 flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-blue-600" />
              Contribute Question to Institutional CBSE Bank
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Categorize questions by cognitive capability, chapter, and CBSE mark scheme rubrics.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddQuestion} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Chapter Name *</label>
                  <Input
                    required
                    value={newChapter}
                    onChange={(e) => setNewChapter(e.target.value)}
                    className="text-xs h-8"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Question Type *</label>
                  <select
                    value={newType}
                    onChange={(e) => {
                      const t = e.target.value as QuestionType;
                      setNewType(t);
                      if (t === 'MCQ' || t === 'ASSERTION_REASON') setNewMarks(1);
                      if (t === 'VSA') setNewMarks(2);
                      if (t === 'SA') setNewMarks(3);
                      if (t === 'LA') setNewMarks(5);
                      if (t === 'CASE_BASED') setNewMarks(4);
                    }}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                  >
                    <option value="MCQ">MCQ (1 Mark)</option>
                    <option value="ASSERTION_REASON">Assertion-Reason (1 Mark)</option>
                    <option value="VSA">Very Short Answer (2 Marks)</option>
                    <option value="SA">Short Answer (3 Marks)</option>
                    <option value="LA">Long Answer (5 Marks)</option>
                    <option value="CASE_BASED">Case-Based (4 Marks)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cognitive Level *</label>
                  <select
                    value={newCognitive}
                    onChange={(e) => setNewCognitive(e.target.value as CognitiveLevel)}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                  >
                    <option value="REMEMBERING">Remembering (Recall)</option>
                    <option value="UNDERSTANDING">Understanding (Concepts)</option>
                    <option value="APPLYING">Applying (Problem-solving)</option>
                    <option value="ANALYZING_EVALUATING">Analyzing / Evaluating (Higher Order)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Marks *</label>
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={newMarks}
                    onChange={(e) => setNewMarks(Number(e.target.value))}
                    className="text-xs h-8"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Question Text & Mathematical Formulations *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Enter full question formulation..."
                  value={newQuestionText}
                  onChange={(e) => setNewQuestionText(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Official Answer Scheme & Step-by-Step Marking Breakdown *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Step 1: Formula [1 mark] • Step 2: Substitution [1 mark] • Step 3: Final Answer [1 mark]"
                  value={newAnswerScheme}
                  onChange={(e) => setNewAnswerScheme(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 text-xs text-slate-800"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveTab('bank')}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  Save Question to Repository
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
