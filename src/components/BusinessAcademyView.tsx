import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  GraduationCap,
  HelpCircle,
  Layers,
  Lightbulb,
  Loader2,
  MessageCircle,
  NotebookPen,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Timer,
  Trash2,
  Upload,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  BUSINESS_FINAL_TEST,
  BUSINESS_PATHWAYS,
  BUSINESS_READING_LIBRARY,
  BusinessLibraryResource,
  BusinessPathwayId,
  BusinessQuizQuestion,
  BusinessQuizSet,
  CustomGeneratedBusinessModule,
  getBusinessPathwayById,
  OPPORTUNITY_CATEGORY_GUIDES,
  VERIFIED_BUSINESS_OPPORTUNITIES,
  VerifiedBusinessOpportunity,
} from '../data/businessAcademyCatalog';
import { createId } from '../db/indexedDb';
import { isSubstantiatedCompletion } from '../engine/evidenceEngine';
import { EVIDENCE_STATUS_LABELS } from '../types/foundation';
import { EmptySanctuary, EnvironmentHero } from './DesignSystem';
import { UniversalStudyUploadManager } from './UniversalStudyUploadManager';

type BusinessWorkspaceTab = 'lessons' | 'flashcards' | 'quizzes' | 'final_test' | 'notes_upload';

const CUSTOM_MODULES_STORAGE_KEY = 'cosmos_business_academy_ai_modules_v1';

interface GradedQuizOutcome {
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  accuracyPct: number;
  masteredConcepts: string[];
  weakConcepts: string[];
  perQuestion: {
    question: BusinessQuizQuestion;
    selectedIndex: number | undefined;
    isCorrect: boolean;
  }[];
}

function gradeQuestions(
  questions: BusinessQuizQuestion[],
  answers: Record<string, number>
): GradedQuizOutcome {
  let correctCount = 0;
  let incorrectCount = 0;
  let skippedCount = 0;
  const masteredSet = new Set<string>();
  const weakSet = new Set<string>();

  const perQuestion = questions.map((q) => {
    const selectedIndex = answers[q.id];
    const isCorrect = selectedIndex === q.correctIndex;
    if (selectedIndex === undefined) {
      skippedCount += 1;
      weakSet.add(q.conceptTag);
    } else if (isCorrect) {
      correctCount += 1;
      masteredSet.add(q.conceptTag);
    } else {
      incorrectCount += 1;
      weakSet.add(q.conceptTag);
    }
    return { question: q, selectedIndex, isCorrect };
  });

  for (const w of weakSet) {
    masteredSet.delete(w);
  }

  const totalQuestions = questions.length;
  const accuracyPct = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return {
    totalQuestions,
    correctCount,
    incorrectCount,
    skippedCount,
    accuracyPct,
    masteredConcepts: Array.from(masteredSet),
    weakConcepts: Array.from(weakSet),
    perQuestion,
  };
}

function loadCustomModules(): CustomGeneratedBusinessModule[] {
  try {
    const raw = localStorage.getItem(CUSTOM_MODULES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCustomModules(modules: CustomGeneratedBusinessModule[]) {
  try {
    localStorage.setItem(CUSTOM_MODULES_STORAGE_KEY, JSON.stringify(modules));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read uploaded PDF file.'));
    reader.readAsDataURL(file);
  });
}

export function BusinessAcademyView() {
  const {
    data,
    saveActivity,
    saveJournalEntry,
    saveOpportunity,
    deleteJournalEntry,
    navigateTo,
    navigationIntent,
    clearNavigationIntent,
    setActiveMentorContext,
    setAvatarBubbleOpen,
    notify,
  } = useFoundation();

  const [selectedPathwayId, setSelectedPathwayId] = useState<BusinessPathwayId>('foundations');
  const [activeTab, setActiveTab] = useState<BusinessWorkspaceTab>('lessons');
  const [activeLessonIndex, setActiveLessonIndex] = useState(0);
  const [showUniversalUploadModal, setShowUniversalUploadModal] = useState(false);

  // Interactive Exercise state per lesson
  const [exerciseSelections, setExerciseSelections] = useState<Record<string, number>>({});
  const [exerciseHintsVisible, setExerciseHintsVisible] = useState<Record<string, boolean>>({});
  const [completedExercises, setCompletedExercises] = useState<Record<string, boolean>>({});

  // Flashcards state
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [flashcardStatus, setFlashcardStatus] = useState<Record<string, 'known' | 'review'>>({});

  // Pathway Quizzes & Unit Assessment state
  const [selectedQuizIndex, setSelectedQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<GradedQuizOutcome | null>(null);
  const [quizSavedMessage, setQuizSavedMessage] = useState<string | null>(null);

  // Cumulative Final Test state
  const [finalAnswers, setFinalAnswers] = useState<Record<string, number>>({});
  const [finalResult, setFinalResult] = useState<GradedQuizOutcome | null>(null);
  const [finalSavedMessage, setFinalSavedMessage] = useState<string | null>(null);

  // Opportunities Directory filters (Pathway 5)
  const [oppTrackFilter, setOppTrackFilter] = useState<string>('All');
  const [selectedCategoryGuide, setSelectedCategoryGuide] = useState<string>('Actual Employment');

  // Reading Library filters (Pathway 6)
  const [libLevelFilter, setLibLevelFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All');
  const [libFormatFilter, setLibFormatFilter] = useState<string>('All');

  // Saved Business Notes composer (stored cleanly in IndexedDB journals under custom_workspace)
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteResourceUrl, setNoteResourceUrl] = useState('');

  // AI Microlearning PDF & Text Upload Lesson Generator state
  const [customModules, setCustomModules] = useState<CustomGeneratedBusinessModule[]>(() =>
    loadCustomModules()
  );
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadText, setUploadText] = useState('');
  const [uploadFileName, setUploadFileName] = useState<string | null>(null);
  const [uploadPdfBase64, setUploadPdfBase64] = useState<string | null>(null);
  const [isGeneratingModule, setIsGeneratingModule] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [activeCustomModuleId, setActiveCustomModuleId] = useState<string | null>(null);
  const [customQuizAnswers, setCustomQuizAnswers] = useState<Record<string, number>>({});
  const [customQuizOutcome, setCustomQuizOutcome] = useState<GradedQuizOutcome | null>(null);

  // Honor incoming navigation intent cleanly
  useEffect(() => {
    if (navigationIntent?.businessPathwayId || navigationIntent?.businessTab) {
      const validIds: BusinessPathwayId[] = [
        'foundations',
        'entrepreneurship',
        'tech_digital',
        'finance_strategy',
        'opportunities_internships',
        'reading_library',
      ];
      if (
        navigationIntent.businessPathwayId &&
        validIds.includes(navigationIntent.businessPathwayId as BusinessPathwayId)
      ) {
        setSelectedPathwayId(navigationIntent.businessPathwayId as BusinessPathwayId);
        setActiveLessonIndex(0);
        setSelectedQuizIndex(0);
        setCardIndex(0);
        setCardFlipped(false);
        setQuizAnswers({});
        setQuizResult(null);
      }
      if (navigationIntent.businessTab) {
        setActiveTab(navigationIntent.businessTab);
      }
      clearNavigationIntent();
    }
  }, [navigationIntent, clearNavigationIntent]);

  const activePathway = useMemo(
    () => getBusinessPathwayById(selectedPathwayId),
    [selectedPathwayId]
  );

  const activeLesson = activePathway.lessons[activeLessonIndex] ?? activePathway.lessons[0];
  const activeQuiz: BusinessQuizSet =
    activePathway.quizzes[selectedQuizIndex] ?? activePathway.quizzes[0];
  const activeFlashcard = activePathway.flashcards[cardIndex] ?? activePathway.flashcards[0];

  // Pull real verified Business mastery records strictly from IndexedDB data.activities (m08 / Business)
  const businessActivityRecords = useMemo(
    () =>
      data.activities
        .filter((a) => a.categoryId === 'm08' || a.subject === 'Business' || a.assessment?.domain === 'Business')
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [data.activities]
  );

  const verifiedBusinessRecords = useMemo(
    () => businessActivityRecords.filter((a) => isSubstantiatedCompletion(a.status)),
    [businessActivityRecords]
  );

  const businessAssessments = useMemo(
    () => verifiedBusinessRecords.filter((a) => Boolean(a.assessment)),
    [verifiedBusinessRecords]
  );

  const businessAccuracyPct = useMemo(() => {
    const totals = businessAssessments.reduce(
      (acc, a) => {
        if (!a.assessment || a.assessment.totalQuestions <= 0) return acc;
        acc.correct += a.assessment.correctCount;
        acc.total += a.assessment.totalQuestions;
        return acc;
      },
      { correct: 0, total: 0 }
    );
    return totals.total > 0 ? Math.round((totals.correct / totals.total) * 100) : null;
  }, [businessAssessments]);

  // Weakness Diagnosis across ALL real scored Business Academy quizzes, unit assessments & final test
  const businessWeakConcepts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const act of businessAssessments) {
      for (const tag of act.assessment?.conceptsNeedingRevision ?? []) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([concept, count]) => ({ concept, count }))
      .sort((a, b) => b.count - a.count);
  }, [businessAssessments]);

  const businessMasteredConcepts = useMemo(() => {
    const set = new Set<string>();
    const weakSet = new Set(businessWeakConcepts.map((w) => w.concept));
    for (const act of businessAssessments) {
      for (const tag of act.assessment?.conceptsMastered ?? []) {
        if (!weakSet.has(tag)) set.add(tag);
      }
    }
    return Array.from(set);
  }, [businessAssessments, businessWeakConcepts]);

  const totalBusinessMinutes = useMemo(
    () =>
      verifiedBusinessRecords.reduce(
        (sum, a) => sum + (a.durationMinutes && a.durationMinutes > 0 ? a.durationMinutes : 0),
        0
      ),
    [verifiedBusinessRecords]
  );

  // Saved Business Academy notes stored in IndexedDB journals
  const savedBusinessNotes = useMemo(
    () =>
      data.journals
        .filter(
          (j) =>
            j.section === 'custom_workspace' &&
            (j.collectionName === 'Business Academy Notes' ||
              (j.tags ?? []).includes('business-academy'))
        )
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [data.journals]
  );

  // Sync Astra's live mentor context strictly to Business Academy so Astra discusses Business—never SAT/ACT/IELTS!
  useEffect(() => {
    setActiveMentorContext({
      learningDomain: 'Business',
      businessPathwayId: activePathway.id,
      businessPathwayTitle: activePathway.title,
      businessLessonTitle: activeLesson?.title,
      businessWeakConcepts: businessWeakConcepts.slice(0, 4).map((w) => w.concept),
    });
  }, [
    activePathway.id,
    activePathway.title,
    activeLesson?.title,
    businessWeakConcepts,
    setActiveMentorContext,
  ]);

  const handleSelectPathway = (pathwayId: BusinessPathwayId) => {
    setSelectedPathwayId(pathwayId);
    setActiveLessonIndex(0);
    setSelectedQuizIndex(0);
    setCardIndex(0);
    setCardFlipped(false);
    setQuizAnswers({});
    setQuizResult(null);
    setQuizSavedMessage(null);
  };

  const handleLogCompletedLessonExercise = async () => {
    if (!activeLesson) return;
    const selectedOpt = exerciseSelections[activeLesson.id];
    if (selectedOpt === undefined) return;
    const isCorrect = selectedOpt === activeLesson.interactiveExercise.correctIndex;
    const now = new Date().toISOString();
    const today = now.slice(0, 10);

    await saveActivity(
      {
        categoryId: 'm08',
        module: 'academy',
        recordType: 'business_lesson',
        title: `Business Academy: ${activeLesson.title}`,
        description: `Completed ${activePathway.title} micro-lesson & interactive exercise (${
          isCorrect ? 'Answered correctly on check' : 'Reviewed explanation after attempt'
        }).`,
        status: isCorrect ? 'completed' : 'assessed',
        activityDate: today,
        durationMinutes: activeLesson.estimatedMinutes,
        subject: 'Business',
        learningOutcome: activeLesson.coreIdea,
        evidence: [
          {
            id: createId('ev'),
            type: 'assessment_result',
            summary: `Interactive exercise completed for "${activeLesson.conceptTag}" (${
              isCorrect ? '1/1 correct' : '0/1 — reviewed feedback'
            }).`,
            createdAt: now,
          },
        ],
        assessment: {
          domain: 'Business',
          topic: activeLesson.title,
          comparableGroupKey: `Business-${activePathway.id}-Exercises`,
          totalQuestions: 1,
          correctCount: isCorrect ? 1 : 0,
          incorrectCount: isCorrect ? 0 : 1,
          skippedCount: 0,
          conceptsMastered: isCorrect ? [activeLesson.conceptTag] : [],
          conceptsNeedingRevision: isCorrect ? [] : [activeLesson.conceptTag],
          rubricNotes: `Business Academy (${activePathway.title}) interactive lesson exercise.`,
        },
        sourceInfo: { originModule: 'academy', sourceType: 'assessment_scored' },
      },
      `Recorded Business Academy lesson "${activeLesson.title}"`
    );

    setCompletedExercises((prev) => ({ ...prev, [activeLesson.id]: true }));
    notify({
      kind: 'success',
      title: 'Business Lesson Recorded',
      detail: `${activeLesson.title} synced to m08 Business Matrix & Home Hub analytics.`,
    });
  };

  const handleGradePathwayQuiz = async () => {
    const outcome = gradeQuestions(activeQuiz.questions, quizAnswers);
    setQuizResult(outcome);
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const achievedMastery =
      activeQuiz.kind === 'unit_assessment' && outcome.accuracyPct >= 80 && outcome.skippedCount === 0;

    await saveActivity(
      {
        categoryId: 'm08',
        module: 'academy',
        recordType: 'assessment',
        title: `Business Academy · ${activePathway.shortTitle}: ${activeQuiz.title}`,
        description: `Scored ${outcome.correctCount}/${outcome.totalQuestions} (${outcome.accuracyPct}%) in ${activePathway.title}.`,
        status: achievedMastery ? 'mastered' : 'assessed',
        activityDate: today,
        durationMinutes: activeQuiz.estimatedMinutes,
        subject: 'Business',
        learningOutcome:
          outcome.weakConcepts.length > 0
            ? `Review next: ${outcome.weakConcepts.join(', ')}`
            : `All tested concepts demonstrated (${outcome.masteredConcepts.join(', ')}).`,
        evidence: [
          {
            id: createId('ev'),
            type: 'assessment_result',
            summary: `${activeQuiz.title}: ${outcome.correctCount}/${outcome.totalQuestions} (${outcome.accuracyPct}%) in group "${activeQuiz.comparableGroupKey}".`,
            createdAt: now,
          },
        ],
        assessment: {
          domain: 'Business',
          topic: `${activePathway.title} — ${activeQuiz.title}`,
          comparableGroupKey: activeQuiz.comparableGroupKey,
          totalQuestions: outcome.totalQuestions,
          correctCount: outcome.correctCount,
          incorrectCount: outcome.incorrectCount,
          skippedCount: outcome.skippedCount,
          conceptsMastered: outcome.masteredConcepts,
          conceptsNeedingRevision: outcome.weakConcepts,
          rubricNotes: `Business Academy ${activeQuiz.kind.replace('_', ' ')} scored assessment.`,
        },
        sourceInfo: { originModule: 'academy', sourceType: 'assessment_scored' },
      },
      `Scored ${activeQuiz.title}: ${outcome.correctCount}/${outcome.totalQuestions} (${outcome.accuracyPct}%)`
    );

    setQuizSavedMessage(
      `Saved ${outcome.correctCount}/${outcome.totalQuestions} (${outcome.accuracyPct}%) to your Verified Mastery Ledger, m08 Business Matrix, and Home Hub charts.`
    );
  };

  const handleGradeFinalTest = async () => {
    const outcome = gradeQuestions(BUSINESS_FINAL_TEST.questions, finalAnswers);
    setFinalResult(outcome);
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const passedMastery =
      outcome.accuracyPct >= BUSINESS_FINAL_TEST.passingMasteryPct && outcome.skippedCount === 0;

    await saveActivity(
      {
        categoryId: 'm08',
        module: 'academy',
        recordType: 'assessment',
        title: BUSINESS_FINAL_TEST.title,
        description: `Cumulative Business Academy Final Test: ${outcome.correctCount}/${outcome.totalQuestions} (${outcome.accuracyPct}%). ${
          passedMastery
            ? 'Verified Mastery threshold (≥80%) achieved.'
            : 'Scored assessment recorded — review flagged weak concepts and retake.'
        }`,
        status: passedMastery ? 'mastered' : 'assessed',
        activityDate: today,
        durationMinutes: BUSINESS_FINAL_TEST.estimatedMinutes,
        subject: 'Business',
        learningOutcome:
          outcome.weakConcepts.length > 0
            ? `Priority business concepts to strengthen: ${outcome.weakConcepts.join(', ')}`
            : 'Demonstrated mastery across all core Business Academy pathways.',
        evidence: [
          {
            id: createId('ev'),
            type: 'assessment_result',
            summary: `Business Academy Final Test: ${outcome.correctCount}/${outcome.totalQuestions} (${outcome.accuracyPct}%) · ${
              passedMastery ? 'Verified Mastery' : 'Assessed'
            }.`,
            createdAt: now,
          },
        ],
        assessment: {
          domain: 'Business',
          topic: BUSINESS_FINAL_TEST.title,
          comparableGroupKey: BUSINESS_FINAL_TEST.comparableGroupKey,
          totalQuestions: outcome.totalQuestions,
          correctCount: outcome.correctCount,
          incorrectCount: outcome.incorrectCount,
          skippedCount: outcome.skippedCount,
          conceptsMastered: outcome.masteredConcepts,
          conceptsNeedingRevision: outcome.weakConcepts,
          rubricNotes: 'Cumulative cross-pathway Business Academy Final Test.',
        },
        sourceInfo: { originModule: 'academy', sourceType: 'assessment_scored' },
      },
      `Completed Business Academy Final Test (${outcome.accuracyPct}%)`
    );

    setFinalSavedMessage(
      passedMastery
        ? `Verified Mastery recorded (${outcome.correctCount}/${outcome.totalQuestions}, ${outcome.accuracyPct}%) in IndexedDB and Home Hub analytics.`
        : `Assessment saved (${outcome.correctCount}/${outcome.totalQuestions}, ${outcome.accuracyPct}%). Review the diagnosed weaknesses below and retake to reach ≥80% mastery.`
    );
  };

  const handleAskAstraAboutBusinessMistake = (q: BusinessQuizQuestion) => {
    setActiveMentorContext({
      learningDomain: 'Business',
      businessPathwayId: activePathway.id,
      businessPathwayTitle: activePathway.title,
      businessLessonTitle: activeLesson?.title,
      missedQuestionPrompt: q.prompt,
      missedConceptTag: q.conceptTag,
      missedStandardExplanation: q.explanation,
      businessWeakConcepts: businessWeakConcepts.slice(0, 4).map((w) => w.concept),
    });
    setAvatarBubbleOpen(true);
  };

  const handleSaveOpportunityToRadar = async (opp: VerifiedBusinessOpportunity) => {
    const now = new Date().toISOString();
    await saveOpportunity({
      id: createId('opp'),
      title: opp.title,
      type:
        opp.category === 'Internships'
          ? 'internship'
          : opp.category === 'Competitions' || opp.category === 'Prizes'
          ? 'competition'
          : opp.category === 'Grants'
          ? 'scholarship'
          : 'free_course',
      provider: opp.provider,
      deadline: opp.typicalDeadline,
      officialUrl: opp.officialUrl,
      eligibilityCriteria: `${opp.eligibility} | Payment: ${opp.payment} | Costs: ${opp.costs}`,
      nationalityRestrictions: 'Verify regional/nationality eligibility on official portal',
      fundingInfo: `${opp.payment} · Costs: ${opp.costs}`,
      verificationDate: now.slice(0, 10),
      sourceType: 'official',
      qualificationStatus: 'not_checked',
      applicationStatus: 'discovered',
      notes: `Added from Business Academy (${opp.category}). Conditions: ${opp.conditions} Caution: ${opp.scamCaution}`,
      createdAt: now,
      updatedAt: now,
      history: [],
    });
    notify({
      kind: 'success',
      title: 'Saved to Opportunity Radar',
      detail: `${opp.title} is now tracked in Opportunity Radar (defaults to "Not Checked" until you verify current deadlines).`,
    });
  };

  const handleSaveResourceToLibrary = async (res: BusinessLibraryResource) => {
    const now = new Date().toISOString();
    await saveJournalEntry(
      {
        id: createId('jrn'),
        section: 'ebook_library',
        title: res.title,
        date: now.slice(0, 10),
        status: 'started',
        body: res.whatItTeaches,
        tags: ['business-academy', res.format.toLowerCase(), res.level.toLowerCase()],
        shelf: 'Global',
        author: res.authorOrProvider,
        subject: `Business Academy · ${getBusinessPathwayById(res.bestForPathway).shortTitle}`,
        sourceUrl: res.officialUrl,
        readingNotes: `Format: ${res.format} · Level: ${res.level} · Cost: ${res.cost}. ${res.whatItTeaches}`,
        createdAt: now,
        updatedAt: now,
        history: [],
      },
      false
    );
    notify({
      kind: 'success',
      title: 'Saved to Personal E-Book Library',
      detail: `"${res.title}" added to your Global E-Book shelf as "Started" (0 XP until you log reading progress).`,
    });
  };

  const handleSaveBusinessNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    const now = new Date().toISOString();
    await saveJournalEntry(
      {
        id: createId('jrn'),
        section: 'custom_workspace',
        collectionName: 'Business Academy Notes',
        title: noteTitle.trim(),
        date: now.slice(0, 10),
        status: 'completed',
        body: noteContent.trim(),
        sourceUrl: noteResourceUrl.trim() || undefined,
        subject: activePathway.title,
        tags: ['business-academy', activePathway.id],
        keyLearning: `Business pathway: ${activePathway.title}`,
        createdAt: now,
        updatedAt: now,
        history: [],
      },
      false
    );
    setNoteTitle('');
    setNoteContent('');
    setNoteResourceUrl('');
    notify({
      kind: 'success',
      title: 'Business Note Saved',
      detail: 'Persisted in IndexedDB under Business Academy Notes & Custom Workspace.',
    });
  };

  const handleFileUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGenerationError(null);
    setUploadFileName(file.name);
    if (!uploadTitle.trim()) {
      setUploadTitle(file.name.replace(/\.[^.]+$/, ''));
    }

    const lower = file.name.toLowerCase();
    if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
      try {
        const b64 = await readFileAsBase64(file);
        setUploadPdfBase64(b64);
      } catch (err) {
        setGenerationError(err instanceof Error ? err.message : 'Unable to read PDF file.');
      }
    } else {
      setUploadPdfBase64(null);
      try {
        const text = await file.text();
        setUploadText(text.slice(0, 24000));
      } catch {
        setGenerationError('Could not read uploaded text file. Try pasting your notes below.');
      }
    }
  };

  const handleGenerateAiLessons = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerationError(null);
    if (!uploadPdfBase64 && !uploadText.trim()) {
      setGenerationError('Upload a PDF/text file or paste business notes before generating lessons.');
      return;
    }

    setIsGeneratingModule(true);
    try {
      const response = await fetch('/api/business/generate-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: uploadTitle.trim() || uploadFileName || 'Custom Business Study Module',
          pathwayId: activePathway.id,
          pathwayTitle: activePathway.title,
          textContent: uploadText.trim() || undefined,
          pdfBase64: uploadPdfBase64 || undefined,
          fileName: uploadFileName || undefined,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || `Generation failed (HTTP ${response.status}).`);
      }

      const generated = payload.module;
      const now = new Date().toISOString();
      const newModId = createId('bmod');
      const newModule: CustomGeneratedBusinessModule = {
        id: newModId,
        title: generated.title || uploadTitle.trim() || 'Generated Business Lesson',
        pathwayId: activePathway.id,
        sourceFileName: uploadFileName || 'Pasted Notes',
        sourceKind: uploadPdfBase64 ? 'pdf' : 'text',
        createdAt: now,
        summary: generated.summary || 'AI-generated interactive business microlearning module.',
        lessons: (generated.lessons ?? []).map(
          (l: CustomGeneratedBusinessModule['lessons'][number], idx: number) => ({
            ...l,
            id: `${newModId}-l${idx + 1}`,
            level:
              l.level === 'Beginner' || l.level === 'Intermediate' || l.level === 'Advanced'
                ? l.level
                : 'Intermediate',
            estimatedMinutes: Number(l.estimatedMinutes) > 0 ? Number(l.estimatedMinutes) : 8,
          })
        ),
        flashcards: (generated.flashcards ?? []).map(
          (fc: CustomGeneratedBusinessModule['flashcards'][number], idx: number) => ({
            ...fc,
            id: `${newModId}-fc${idx + 1}`,
            level: 'Intermediate',
          })
        ),
        quizQuestions: (generated.quizQuestions ?? []).map(
          (q: BusinessQuizQuestion, idx: number) => ({
            ...q,
            id: `${newModId}-q${idx + 1}`,
          })
        ),
      };

      const nextList = [newModule, ...customModules];
      setCustomModules(nextList);
      saveCustomModules(nextList);
      setActiveCustomModuleId(newModId);
      setCustomQuizAnswers({});
      setCustomQuizOutcome(null);
      setUploadTitle('');
      setUploadText('');
      setUploadFileName(null);
      setUploadPdfBase64(null);

      notify({
        kind: 'success',
        title: 'AI Business Module Generated',
        detail: `Created ${newModule.lessons.length} lessons, ${newModule.flashcards.length} flashcards & ${newModule.quizQuestions.length} quiz questions.`,
      });
    } catch (err) {
      setGenerationError(
        err instanceof Error
          ? err.message
          : 'Unable to reach AI lesson generator. Please check your connection and try again.'
      );
    } finally {
      setIsGeneratingModule(false);
    }
  };

  const activeCustomModule = useMemo(
    () => customModules.find((m) => m.id === activeCustomModuleId) ?? customModules[0] ?? null,
    [customModules, activeCustomModuleId]
  );

  const handleGradeCustomModuleQuiz = async () => {
    if (!activeCustomModule || activeCustomModule.quizQuestions.length === 0) return;
    const outcome = gradeQuestions(activeCustomModule.quizQuestions, customQuizAnswers);
    setCustomQuizOutcome(outcome);
    const now = new Date().toISOString();
    await saveActivity(
      {
        categoryId: 'm08',
        module: 'academy',
        recordType: 'assessment',
        title: `Business AI Module Quiz: ${activeCustomModule.title}`,
        description: `Scored ${outcome.correctCount}/${outcome.totalQuestions} (${outcome.accuracyPct}%) on uploaded source "${activeCustomModule.sourceFileName}".`,
        status: outcome.accuracyPct >= 80 && outcome.skippedCount === 0 ? 'mastered' : 'assessed',
        activityDate: now.slice(0, 10),
        durationMinutes: 10,
        subject: 'Business',
        evidence: [
          {
            id: createId('ev'),
            type: 'assessment_result',
            summary: `Custom Business module quiz (${activeCustomModule.sourceFileName}): ${outcome.correctCount}/${outcome.totalQuestions} (${outcome.accuracyPct}%).`,
            createdAt: now,
          },
        ],
        assessment: {
          domain: 'Business',
          topic: activeCustomModule.title,
          comparableGroupKey: `Business-Custom-${activeCustomModule.pathwayId}`,
          totalQuestions: outcome.totalQuestions,
          correctCount: outcome.correctCount,
          incorrectCount: outcome.incorrectCount,
          skippedCount: outcome.skippedCount,
          conceptsMastered: outcome.masteredConcepts,
          conceptsNeedingRevision: outcome.weakConcepts,
          rubricNotes: `Generated from uploaded ${activeCustomModule.sourceKind.toUpperCase()} (${activeCustomModule.sourceFileName}).`,
        },
        sourceInfo: { originModule: 'academy', sourceType: 'assessment_scored' },
      },
      `Scored custom Business module "${activeCustomModule.title}" (${outcome.accuracyPct}%)`
    );
    notify({
      kind: 'success',
      title: 'Custom Quiz Saved',
      detail: `${outcome.correctCount}/${outcome.totalQuestions} (${outcome.accuracyPct}%) recorded to Business mastery.`,
    });
  };

  const filteredOpportunities = useMemo(() => {
    if (oppTrackFilter === 'All') return VERIFIED_BUSINESS_OPPORTUNITIES;
    return VERIFIED_BUSINESS_OPPORTUNITIES.filter((o) => o.track === oppTrackFilter);
  }, [oppTrackFilter]);

  const filteredLibrary = useMemo(() => {
    return BUSINESS_READING_LIBRARY.filter((item) => {
      if (libLevelFilter !== 'All' && item.level !== libLevelFilter) return false;
      if (libFormatFilter !== 'All' && item.format !== libFormatFilter) return false;
      return true;
    });
  }, [libLevelFilter, libFormatFilter]);

  return (
    <div className="space-y-7">
      {/* Dedicated Business Academy Atmospheric Hero */}
      <EnvironmentHero
        environment="scholar"
        kicker="Business Academy · Beginner to Advanced Interactive Microlearning"
        title="Business Academy & Entrepreneurship Studio"
        description="A dedicated workspace for understanding business from first principles—foundations, entrepreneurship, digital & AI products, finance & strategy, verified opportunities with scam protection, and curated business reading."
        actions={
          <>
            <button
              type="button"
              onClick={() => setActiveTab('final_test')}
              className="world-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl whitespace-nowrap cursor-pointer"
            >
              <Award className="w-4 h-4" />
              Cumulative Final Test
            </button>
            <button
              type="button"
              onClick={() => setShowUniversalUploadModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl bg-[#FAF5EE]/20 hover:bg-[#FAF5EE]/30 text-[#FAF6EE] border border-white/35 backdrop-blur-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Upload Study Material
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('notes_upload')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl bg-[#FAF5EE]/15 hover:bg-[#FAF5EE]/24 text-[#FAF6EE] border border-white/25 backdrop-blur-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              Business AI Notes Tab
            </button>
            <button
              type="button"
              onClick={() =>
                navigateTo('focus_matrix', { focusAnchor: 'timer', focusCategoryId: 'm08' })
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl bg-[#FAF5EE]/12 hover:bg-[#FAF5EE]/20 text-[#FAF6EE] border border-white/20 backdrop-blur-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Timer className="w-4 h-4" />
              Focus Session (m08)
            </button>
          </>
        }
      />

      {/* 4-Column Honest Business Mastery Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="world-panel p-4">
          <div className="text-[11px] world-text-muted">Verified Business Records</div>
          <div className="mt-1.5 text-2xl font-mono font-semibold tabular-nums world-text">
            {verifiedBusinessRecords.length}
          </div>
          <div className="mt-1 text-[11px] world-text-soft font-mono tabular-nums">
            {totalBusinessMinutes > 0
              ? `${(totalBusinessMinutes / 60).toFixed(1)} hrs logged on m08`
              : 'No data yet · Complete a lesson or quiz'}
          </div>
        </div>
        <div className="world-panel p-4">
          <div className="text-[11px] world-text-muted">Assessed Business Accuracy</div>
          <div
            className="mt-1.5 text-2xl font-mono font-semibold tabular-nums"
            style={{ color: 'var(--accent-primary)' }}
          >
            {businessAccuracyPct !== null ? `${businessAccuracyPct}%` : 'Not assessed'}
          </div>
          <div className="mt-1 text-[11px] world-text-soft font-mono tabular-nums">
            {businessAssessments.length} scored quiz/unit/final attempt(s)
          </div>
        </div>
        <div className="world-panel p-4">
          <div className="text-[11px] world-text-muted">Concepts Diagnosed for Review</div>
          <div
            className="mt-1.5 text-2xl font-mono font-semibold tabular-nums"
            style={{ color: businessWeakConcepts.length > 0 ? 'var(--accent-earth)' : 'var(--accent-sage)' }}
          >
            {businessWeakConcepts.length}
          </div>
          <div className="mt-1 text-[11px] world-text-soft truncate">
            {businessWeakConcepts[0]
              ? `Top gap: ${businessWeakConcepts[0].concept}`
              : 'No business gaps flagged yet'}
          </div>
        </div>
        <div className="world-panel p-4">
          <div className="text-[11px] world-text-muted">Saved Notes &amp; AI Modules</div>
          <div className="mt-1.5 text-2xl font-mono font-semibold tabular-nums world-text">
            {savedBusinessNotes.length + customModules.length}
          </div>
          <div className="mt-1 text-[11px] world-text-soft font-mono tabular-nums">
            {savedBusinessNotes.length} note(s) · {customModules.length} AI module(s)
          </div>
        </div>
      </section>

      {/* 6 Learning Pathways Selector Grid */}
      <section className="world-panel p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-lg font-semibold world-text">
              Six Business Learning Pathways
            </h2>
            <p className="text-xs world-text-muted mt-0.5">
              Select any pathway to study structured beginner-to-advanced lessons, practical examples, exercises, flashcards, 2 quizzes, and a unit assessment.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums world-text-soft shrink-0">
            Active: {activePathway.number}. {activePathway.shortTitle}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {BUSINESS_PATHWAYS.map((pathway) => {
            const isSelected = pathway.id === activePathway.id;
            return (
              <button
                key={pathway.id}
                type="button"
                onClick={() => handleSelectPathway(pathway.id)}
                className={`text-left rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  isSelected
                    ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] shadow-xs'
                    : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono tabular-nums font-semibold" style={{ color: 'var(--accent-primary)' }}>
                    {pathway.number}
                  </span>
                  <span className="world-text-soft">
                    {pathway.level} · {pathway.lessons.length} lesson{pathway.lessons.length === 1 ? '' : 's'} · {pathway.quizzes.length} checks
                  </span>
                </div>
                <div>
                  <div className="text-sm font-semibold world-text leading-snug">
                    {pathway.title}
                  </div>
                  <div className="text-xs world-text-muted mt-1 line-clamp-2 leading-relaxed">
                    {pathway.tagline}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Pathway Workspace Header + Mode Tabs */}
      <section className="world-panel p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-[var(--world-border)]">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs world-text-soft">
              <Briefcase className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Pathway {activePathway.number}</span>
              <span aria-hidden="true">·</span>
              <span>{activePathway.level}</span>
              <span aria-hidden="true">·</span>
              <span>Strictly Business &amp; Entrepreneurship Curriculum</span>
            </div>
            <h2 className="font-serif-display text-2xl font-semibold world-text">
              {activePathway.title}
            </h2>
            <p className="text-sm world-text-muted leading-relaxed">{activePathway.overview}</p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)] shrink-0"
            role="tablist"
            aria-label="Business Academy course modes"
          >
            {(
              [
                { id: 'lessons', label: 'Lessons & Exercises' },
                { id: 'flashcards', label: `Flashcards (${activePathway.flashcards.length})` },
                { id: 'quizzes', label: `Quizzes & Unit Test (${activePathway.quizzes.length})` },
                { id: 'final_test', label: 'Final Test & Mastery' },
                { id: 'notes_upload', label: 'AI Upload & Notes' },
              ] as { id: BusinessWorkspaceTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] shadow-xs'
                    : 'world-text-muted hover:text-[var(--world-text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ================================================================
            TAB 1: LESSONS, PRACTICAL EXAMPLES & INTERACTIVE EXERCISES
           ================================================================ */}
        {activeTab === 'lessons' && (
          <div className="space-y-6 motion-tab-enter">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Syllabus Rail */}
              <aside className="lg:col-span-4 space-y-3">
                <div className="text-xs font-semibold world-text">
                  Pathway Syllabus ({activePathway.lessons.length} lessons)
                </div>
                <div className="space-y-2">
                  {activePathway.lessons.map((lesson, idx) => {
                    const isCurrent = idx === activeLessonIndex;
                    const isDone = Boolean(completedExercises[lesson.id]);
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => setActiveLessonIndex(idx)}
                        className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]'
                            : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] world-text-soft">
                          <span className="font-mono tabular-nums">
                            Lesson {idx + 1} · {lesson.estimatedMinutes} min
                          </span>
                          {isDone && (
                            <span
                              className="inline-flex items-center gap-1 font-medium"
                              style={{ color: 'var(--accent-sage)' }}
                            >
                              <CheckCircle2 className="w-3 h-3" /> Logged
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-semibold world-text mt-1 leading-snug">
                          {lesson.title}
                        </div>
                        <div className="text-[11px] world-text-muted mt-0.5 truncate">
                          {lesson.conceptTag}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Pathway Learning Outcomes */}
                <div className="world-inset p-4 space-y-2 text-xs">
                  <div className="font-semibold world-text">What You Will Master</div>
                  <ul className="space-y-1.5 pl-4 list-disc world-text-muted leading-relaxed">
                    {activePathway.outcomes.map((o, i) => (
                      <li key={i}>{o}</li>
                    ))}
                  </ul>
                </div>
              </aside>

              {/* Right Active Micro-Lesson Stage */}
              <div className="lg:col-span-8 space-y-5">
                {activeLesson && (
                  <>
                    <article className="world-inset p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs world-text-soft">
                        <span>
                          {activeLesson.level} · {activeLesson.conceptTag} · ~{activeLesson.estimatedMinutes} min
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={activeLessonIndex === 0}
                            onClick={() => setActiveLessonIndex((i) => Math.max(0, i - 1))}
                            className="world-btn-soft p-1.5 rounded-lg disabled:opacity-40 cursor-pointer"
                            aria-label="Previous lesson"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono tabular-nums">
                            {activeLessonIndex + 1} / {activePathway.lessons.length}
                          </span>
                          <button
                            type="button"
                            disabled={activeLessonIndex >= activePathway.lessons.length - 1}
                            onClick={() =>
                              setActiveLessonIndex((i) =>
                                Math.min(activePathway.lessons.length - 1, i + 1)
                              )
                            }
                            className="world-btn-soft p-1.5 rounded-lg disabled:opacity-40 cursor-pointer"
                            aria-label="Next lesson"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h3 className="font-serif-display text-xl font-semibold world-text">
                        {activeLesson.title}
                      </h3>

                      {/* Core Idea Callout */}
                      <div className="p-3.5 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] text-sm world-text leading-relaxed">
                        <span className="font-semibold" style={{ color: 'var(--accent-primary)' }}>
                          Core Principle:{' '}
                        </span>
                        {activeLesson.coreIdea}
                      </div>

                      {/* Step-by-Step Explanations */}
                      <div className="space-y-2.5 text-sm world-text-muted leading-relaxed">
                        {activeLesson.explanation.map((para, idx) => (
                          <p key={idx}>{para}</p>
                        ))}
                      </div>

                      {/* Practical Real-World Example */}
                      <div className="p-4 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] space-y-2 text-xs">
                        <div className="flex items-center gap-1.5 font-semibold world-text">
                          <Lightbulb className="w-4 h-4 text-[var(--accent-earth)]" />
                          <span>Practical Example</span>
                        </div>
                        <p className="world-text font-medium">{activeLesson.practicalExample.scenario}</p>
                        <p className="world-text-muted leading-relaxed">
                          {activeLesson.practicalExample.breakdown}
                        </p>
                        <p className="pt-1.5 border-t border-[var(--world-border)] world-text">
                          <strong style={{ color: 'var(--accent-sage)' }}>Key Takeaway: </strong>
                          {activeLesson.practicalExample.takeaway}
                        </p>
                      </div>
                    </article>

                    {/* Interactive Exercise Card */}
                    <div className="world-inset p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-semibold world-text">
                          Interactive Exercise: Apply This Concept
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExerciseHintsVisible((prev) => ({
                              ...prev,
                              [activeLesson.id]: !prev[activeLesson.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 text-xs world-text-muted hover:text-[var(--accent-primary)] cursor-pointer"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          {exerciseHintsVisible[activeLesson.id] ? 'Hide Hint' : 'Show Hint'}
                        </button>
                      </div>

                      <p className="text-sm world-text leading-relaxed">
                        {activeLesson.interactiveExercise.prompt}
                      </p>

                      {exerciseHintsVisible[activeLesson.id] && (
                        <div className="p-3 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] text-xs world-text-muted">
                          <strong className="world-text">Hint: </strong>
                          {activeLesson.interactiveExercise.hint}
                        </div>
                      )}

                      <div className="space-y-2">
                        {activeLesson.interactiveExercise.options.map((opt, idx) => {
                          const chosen = exerciseSelections[activeLesson.id];
                          const isSelected = chosen === idx;
                          const isCorrectOption = idx === activeLesson.interactiveExercise.correctIndex;
                          const hasAnswered = chosen !== undefined;

                          let borderClass = 'border-[var(--world-border)] bg-[var(--world-surface)]';
                          if (hasAnswered && isSelected && isCorrectOption) {
                            borderClass = 'border-[var(--accent-sage)] bg-[var(--world-surface)]';
                          } else if (hasAnswered && isSelected && !isCorrectOption) {
                            borderClass = 'border-[var(--accent-earth)] bg-[var(--world-surface)]';
                          }

                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                setExerciseSelections((prev) => ({ ...prev, [activeLesson.id]: idx }))
                              }
                              className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer flex items-start gap-2.5 ${borderClass} hover:border-[var(--accent-primary)]`}
                            >
                              <span className="font-mono font-semibold world-text-soft shrink-0">
                                {String.fromCharCode(65 + idx)}.
                              </span>
                              <span className="world-text leading-relaxed">{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {exerciseSelections[activeLesson.id] !== undefined && (
                        <div className="p-3.5 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] space-y-2.5 text-xs">
                          <div
                            className="font-semibold"
                            style={{
                              color:
                                exerciseSelections[activeLesson.id] ===
                                activeLesson.interactiveExercise.correctIndex
                                  ? 'var(--accent-sage)'
                                  : 'var(--accent-earth)',
                            }}
                          >
                            {exerciseSelections[activeLesson.id] ===
                            activeLesson.interactiveExercise.correctIndex
                              ? 'Correct — Solid Business Reasoning'
                              : 'Not Quite — Review the Business Logic'}
                          </div>
                          <p className="world-text-muted leading-relaxed">
                            {exerciseSelections[activeLesson.id] ===
                            activeLesson.interactiveExercise.correctIndex
                              ? activeLesson.interactiveExercise.feedbackCorrect
                              : activeLesson.interactiveExercise.feedbackIncorrect}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={handleLogCompletedLessonExercise}
                              className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {completedExercises[activeLesson.id]
                                ? 'Logged to Business Mastery'
                                : 'Log Verified Lesson Progress'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveTab('quizzes')}
                              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
                            >
                              Take Pathway Quizzes <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* PATHWAY 5 SPECIAL MODULE — 7-TYPE OPPORTUNITY CLASSIFIER & VERIFIED OPPORTUNITIES DIRECTORY */}
            {activePathway.id === 'opportunities_internships' && (
              <div className="space-y-6 pt-5 border-t border-[var(--world-border)]">
                {/* 7-Category Comparison Guide */}
                <div className="space-y-4">
                  <div>
                    <h3 className="font-serif-display text-lg font-semibold world-text">
                      Distinguishing 7 Opportunity Types: Payment, Eligibility, Costs &amp; Scam Red Flags
                    </h3>
                    <p className="text-xs world-text-muted mt-0.5">
                      Inspect the exact legal, financial, and safety difference between real jobs, internships, competitions, grants, prizes, freelance contracts, and training certificates.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Opportunity type selector">
                    {OPPORTUNITY_CATEGORY_GUIDES.map((guide) => (
                      <button
                        key={guide.kind}
                        type="button"
                        onClick={() => setSelectedCategoryGuide(guide.kind)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          selectedCategoryGuide === guide.kind
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] border-[var(--accent-primary)]'
                            : 'world-btn-soft'
                        }`}
                      >
                        {guide.kind}
                      </button>
                    ))}
                  </div>

                  {OPPORTUNITY_CATEGORY_GUIDES.filter((g) => g.kind === selectedCategoryGuide).map(
                    (guide) => (
                      <div key={guide.kind} className="world-inset p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="space-y-2.5">
                          <div className="text-sm font-semibold world-text">{guide.kind}</div>
                          <p className="world-text-muted leading-relaxed">{guide.whatItIs}</p>
                          <dl className="space-y-1.5 pt-2 border-t border-[var(--world-border)]">
                            <div>
                              <dt className="font-semibold world-text">Payment &amp; Compensation</dt>
                              <dd className="world-text-muted">{guide.paymentReality}</dd>
                            </div>
                            <div>
                              <dt className="font-semibold world-text">Typical Eligibility</dt>
                              <dd className="world-text-muted">{guide.typicalEligibility}</dd>
                            </div>
                            <div>
                              <dt className="font-semibold world-text">Typical Costs</dt>
                              <dd className="world-text-muted">{guide.typicalCosts}</dd>
                            </div>
                            <div>
                              <dt className="font-semibold world-text">Key Conditions</dt>
                              <dd className="world-text-muted">{guide.keyConditions}</dd>
                            </div>
                          </dl>
                        </div>

                        <div className="p-4 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] space-y-2.5">
                          <div
                            className="flex items-center gap-1.5 font-semibold"
                            style={{ color: 'var(--accent-earth)' }}
                          >
                            <ShieldAlert className="w-4 h-4 shrink-0" />
                            <span>Scam &amp; Fee-Trap Red Flags for {guide.kind}</span>
                          </div>
                          <ul className="space-y-1.5 pl-4 list-disc world-text-muted leading-relaxed">
                            {guide.scamRedFlags.map((flag, i) => (
                              <li key={i}>{flag}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )
                  )}
                </div>

                {/* Verified Business Opportunities & Internships Directory */}
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-serif-display text-lg font-semibold world-text">
                        Verified Business Opportunities, Internships &amp; Startup Programs
                      </h3>
                      <p className="text-xs world-text-muted mt-0.5">
                        Every listing shows transparent payment terms, costs, eligibility, conditions, and scam cautions. Save directly to Opportunity Radar.
                      </p>
                    </div>
                    <select
                      aria-label="Filter verified business opportunities by track"
                      value={oppTrackFilter}
                      onChange={(e) => setOppTrackFilter(e.target.value)}
                      className="world-input px-3 py-1.5 text-xs"
                    >
                      <option value="All">All Tracks ({VERIFIED_BUSINESS_OPPORTUNITIES.length})</option>
                      <option value="Verified Internships">Verified Internships</option>
                      <option value="Startup Programs">Startup Programs</option>
                      <option value="Entrepreneurship Competitions">Entrepreneurship Competitions</option>
                      <option value="Incubators & Accelerators">Incubators &amp; Accelerators</option>
                      <option value="Free Business Education">Free Business Education</option>
                      <option value="Legitimate Paid Opportunities">Legitimate Paid Opportunities</option>
                      <option value="Student Entrepreneurship Programs">Student Entrepreneurship Programs</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {filteredOpportunities.map((opp) => (
                      <article
                        key={opp.id}
                        className="world-inset p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[11px] world-text-soft">
                            <span>
                              {opp.category} · {opp.track}
                            </span>
                            <span className="font-mono">{opp.typicalDeadline}</span>
                          </div>
                          <h4 className="text-sm font-semibold world-text">{opp.title}</h4>
                          <div className="text-[11px] world-text-muted">Provider: {opp.provider}</div>
                          <dl className="space-y-1 pt-2 border-t border-[var(--world-border)] text-[11px]">
                            <div>
                              <span className="font-semibold world-text">Payment: </span>
                              <span className="world-text-muted">{opp.payment}</span>
                            </div>
                            <div>
                              <span className="font-semibold world-text">Eligibility: </span>
                              <span className="world-text-muted">{opp.eligibility}</span>
                            </div>
                            <div>
                              <span className="font-semibold world-text">Costs: </span>
                              <span className="world-text-muted">{opp.costs}</span>
                            </div>
                            <div>
                              <span className="font-semibold world-text">Conditions: </span>
                              <span className="world-text-muted">{opp.conditions}</span>
                            </div>
                            <div style={{ color: 'var(--accent-earth)' }}>
                              <span className="font-semibold">Safety Check: </span>
                              <span>{opp.scamCaution}</span>
                            </div>
                          </dl>
                        </div>

                        <div className="pt-2.5 border-t border-[var(--world-border)] flex flex-wrap items-center justify-between gap-2">
                          <a
                            href={opp.officialUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium hover:underline"
                            style={{ color: 'var(--accent-primary)' }}
                          >
                            Official Portal <ExternalLink className="w-3 h-3" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleSaveOpportunityToRadar(opp)}
                            className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> Save to Opportunity Radar
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* PATHWAY 6 SPECIAL MODULE — CURATED BUSINESS READING LIBRARY */}
            {activePathway.id === 'reading_library' && (
              <div className="space-y-4 pt-5 border-t border-[var(--world-border)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif-display text-lg font-semibold world-text">
                      Curated Business Books, Free Websites, Open Courses &amp; Practical Toolkits
                    </h3>
                    <p className="text-xs world-text-muted mt-0.5">
                      Every resource explains clearly what it teaches and connects directly to your Personal E-Book Library.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Filter library by level"
                      value={libLevelFilter}
                      onChange={(e) =>
                        setLibLevelFilter(
                          e.target.value as 'All' | 'Beginner' | 'Intermediate' | 'Advanced'
                        )
                      }
                      className="world-input px-3 py-1.5 text-xs"
                    >
                      <option value="All">All Levels</option>
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                    <select
                      aria-label="Filter library by format"
                      value={libFormatFilter}
                      onChange={(e) => setLibFormatFilter(e.target.value)}
                      className="world-input px-3 py-1.5 text-xs"
                    >
                      <option value="All">All Formats</option>
                      <option value="Book">Books</option>
                      <option value="Free Website">Free Websites</option>
                      <option value="Open Course">Open Courses</option>
                      <option value="Practical Toolkit">Practical Toolkits</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {filteredLibrary.map((res) => (
                    <article
                      key={res.id}
                      className="world-inset p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] world-text-soft">
                          <span>
                            {res.format} · {res.level}
                          </span>
                          <span
                            className="font-medium"
                            style={{
                              color:
                                res.cost === 'Free' ? 'var(--accent-sage)' : 'var(--world-text-muted)',
                            }}
                          >
                            {res.cost}
                          </span>
                        </div>
                        <h4 className="text-sm font-semibold world-text">{res.title}</h4>
                        <div className="text-[11px] world-text-soft">By {res.authorOrProvider}</div>
                        <p className="world-text-muted leading-relaxed pt-1">{res.whatItTeaches}</p>
                      </div>

                      <div className="pt-2.5 border-t border-[var(--world-border)] flex flex-wrap items-center justify-between gap-2">
                        <a
                          href={res.officialUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium hover:underline"
                          style={{ color: 'var(--accent-primary)' }}
                        >
                          Open Resource <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleSaveResourceToLibrary(res)}
                          className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                        >
                          <BookOpen className="w-3 h-3" /> Save to E-Book Library
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            TAB 2: INTERACTIVE FLASHCARDS
           ================================================================ */}
        {activeTab === 'flashcards' && activeFlashcard && (
          <div className="space-y-5 motion-tab-enter max-w-2xl mx-auto">
            <div className="flex items-center justify-between text-xs world-text-muted">
              <span>
                {activePathway.title} Flashcard Deck · Card{' '}
                <strong className="font-mono tabular-nums world-text">
                  {cardIndex + 1} / {activePathway.flashcards.length}
                </strong>
              </span>
              <span className="font-mono tabular-nums">
                Known:{' '}
                {
                  activePathway.flashcards.filter((c) => flashcardStatus[c.id] === 'known')
                    .length
                }{' '}
                · Review:{' '}
                {
                  activePathway.flashcards.filter((c) => flashcardStatus[c.id] === 'review')
                    .length
                }
              </span>
            </div>

            <button
              type="button"
              onClick={() => setCardFlipped((f) => !f)}
              className="w-full min-h-[220px] world-inset p-8 text-left flex flex-col justify-between gap-4 hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-[11px] world-text-soft">
                <span>
                  {cardFlipped ? 'Explanation & Mental Model' : 'Concept Prompt'} ·{' '}
                  {activeFlashcard.conceptTag}
                </span>
                <span>{cardFlipped ? 'Click to flip back' : 'Click to reveal answer'}</span>
              </div>

              <div className="my-auto">
                {!cardFlipped ? (
                  <div className="font-serif-display text-2xl font-semibold world-text text-center">
                    {activeFlashcard.front}
                  </div>
                ) : (
                  <p className="text-sm world-text leading-relaxed text-center max-w-xl mx-auto">
                    {activeFlashcard.back}
                  </p>
                )}
              </div>

              <div className="text-[11px] world-text-soft text-center">
                Level: {activeFlashcard.level}
              </div>
            </button>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCardIndex((i) =>
                      i === 0 ? activePathway.flashcards.length - 1 : i - 1
                    );
                    setCardFlipped(false);
                  }}
                  className="world-btn-soft inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Previous
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCardIndex((i) => (i + 1) % activePathway.flashcards.length);
                    setCardFlipped(false);
                  }}
                  className="world-btn-soft inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs cursor-pointer"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFlashcardStatus((prev) => ({ ...prev, [activeFlashcard.id]: 'review' }));
                    setCardIndex((i) => (i + 1) % activePathway.flashcards.length);
                    setCardFlipped(false);
                  }}
                  className="world-btn-soft px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
                  style={{ color: 'var(--accent-earth)' }}
                >
                  Needs Review
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlashcardStatus((prev) => ({ ...prev, [activeFlashcard.id]: 'known' }));
                    setCardIndex((i) => (i + 1) % activePathway.flashcards.length);
                    setCardFlipped(false);
                  }}
                  className="world-btn-primary px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
                >
                  I Know This
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            TAB 3: QUIZZES (2 PER PATHWAY) & UNIT ASSESSMENT + WEAKNESS DIAGNOSIS
           ================================================================ */}
        {activeTab === 'quizzes' && (
          <div className="space-y-5 motion-tab-enter">
            {/* Select Quiz 1, Quiz 2, or Unit Assessment */}
            <div className="flex flex-wrap items-center gap-2">
              {activePathway.quizzes.map((qz, idx) => (
                <button
                  key={qz.id}
                  type="button"
                  onClick={() => {
                    setSelectedQuizIndex(idx);
                    setQuizAnswers({});
                    setQuizResult(null);
                    setQuizSavedMessage(null);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    idx === selectedQuizIndex
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] border-[var(--accent-primary)]'
                      : 'world-btn-soft'
                  }`}
                >
                  {qz.title}
                </button>
              ))}
            </div>

            <div className="world-inset p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
                <div>
                  <h3 className="font-serif-display text-lg font-semibold world-text">
                    {activeQuiz.title}
                  </h3>
                  <p className="text-xs world-text-muted mt-0.5">{activeQuiz.description}</p>
                </div>
                <span className="text-xs font-mono tabular-nums world-text-soft">
                  {activeQuiz.questions.length} questions · ~{activeQuiz.estimatedMinutes} min
                </span>
              </div>

              <div className="space-y-5">
                {activeQuiz.questions.map((q, qIdx) => {
                  const chosen = quizAnswers[q.id];
                  const gradedRow = quizResult?.perQuestion.find((r) => r.question.id === q.id);

                  return (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-sm font-medium world-text leading-relaxed">
                          <span className="font-mono text-xs world-text-soft mr-2">
                            Q{qIdx + 1}.
                          </span>
                          {q.prompt}
                        </div>
                        <span className="text-[11px] world-text-soft shrink-0">{q.conceptTag}</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = chosen === optIdx;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() =>
                                setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                              className={`text-left px-3 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer flex items-start gap-2 ${
                                isSelected
                                  ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] world-text font-medium'
                                  : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] world-text-muted hover:text-[var(--world-text)]'
                              }`}
                            >
                              <span className="font-mono shrink-0">
                                {String.fromCharCode(65 + optIdx)}.
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {gradedRow && (
                        <div className="pt-2.5 border-t border-[var(--world-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div className="space-y-1">
                            <span
                              className="font-semibold"
                              style={{
                                color: gradedRow.isCorrect
                                  ? 'var(--accent-sage)'
                                  : 'var(--accent-earth)',
                              }}
                            >
                              {gradedRow.isCorrect
                                ? 'Correct'
                                : gradedRow.selectedIndex === undefined
                                ? 'Skipped'
                                : `Incorrect — Correct Answer: ${String.fromCharCode(65 + q.correctIndex)}`}
                            </span>
                            <p className="world-text-muted">{q.explanation}</p>
                          </div>
                          {!gradedRow.isCorrect && (
                            <button
                              type="button"
                              onClick={() => handleAskAstraAboutBusinessMistake(q)}
                              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium shrink-0 cursor-pointer"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                              Ask Astra to Explain
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGradePathwayQuiz}
                    className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Submit &amp; Record Score
                  </button>
                  {quizResult && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuizAnswers({});
                        setQuizResult(null);
                        setQuizSavedMessage(null);
                      }}
                      className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Retake
                    </button>
                  )}
                </div>

                {quizResult && (
                  <div className="text-xs font-mono tabular-nums world-text">
                    Score:{' '}
                    <strong>
                      {quizResult.correctCount}/{quizResult.totalQuestions} ({quizResult.accuracyPct}%)
                    </strong>
                    {quizResult.weakConcepts.length > 0 && (
                      <span className="ml-2" style={{ color: 'var(--accent-earth)' }}>
                        · Diagnose: {quizResult.weakConcepts.join(', ')}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {quizSavedMessage && (
                <div
                  className="p-3 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] text-xs"
                  style={{ color: 'var(--accent-sage)' }}
                >
                  {quizSavedMessage}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================
            TAB 4: CUMULATIVE FINAL TEST, WEAKNESS DIAGNOSIS & VERIFIED MASTERY RECORDS
           ================================================================ */}
        {activeTab === 'final_test' && (
          <div className="space-y-6 motion-tab-enter">
            {/* Live Weakness Diagnosis & Mastery Status Banner */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="world-inset p-4 space-y-2.5">
                <div className="flex items-center gap-2 font-semibold world-text">
                  <AlertTriangle className="w-4 h-4 text-[var(--accent-earth)]" />
                  <span>Live Business Weakness Diagnosis</span>
                </div>
                {businessWeakConcepts.length === 0 ? (
                  <p className="world-text-muted">
                    No weak business concepts flagged yet. Complete quizzes, unit assessments, or the Final Test below to surface genuine diagnostic gaps.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {businessWeakConcepts.map((item) => (
                      <li
                        key={item.concept}
                        className="flex items-center justify-between gap-2 py-1 border-b border-[var(--world-border)] last:border-0"
                      >
                        <span className="world-text font-medium">{item.concept}</span>
                        <span className="font-mono tabular-nums" style={{ color: 'var(--accent-earth)' }}>
                          Missed {item.count}x
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="world-inset p-4 space-y-2.5">
                <div className="flex items-center gap-2 font-semibold world-text">
                  <ShieldCheck className="w-4 h-4 text-[var(--accent-sage)]" />
                  <span>Verified Business Concepts Mastered</span>
                </div>
                {businessMasteredConcepts.length === 0 ? (
                  <p className="world-text-muted">
                    Mastered concepts appear only after you answer Business Academy questions accurately in scored checks.
                  </p>
                ) : (
                  <div className="text-xs world-text-muted leading-relaxed">
                    {businessMasteredConcepts.join(' · ')}
                  </div>
                )}
              </div>
            </div>

            {/* 10-Question Cumulative Final Test */}
            <div className="world-inset p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[var(--world-border)]">
                <div>
                  <h3 className="font-serif-display text-xl font-semibold world-text">
                    {BUSINESS_FINAL_TEST.title}
                  </h3>
                  <p className="text-xs world-text-muted mt-0.5">
                    {BUSINESS_FINAL_TEST.description} Score ≥ {BUSINESS_FINAL_TEST.passingMasteryPct}% with 0 skipped questions to earn a Verified Mastery record.
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums world-text-soft">
                  {BUSINESS_FINAL_TEST.questions.length} questions · ~{BUSINESS_FINAL_TEST.estimatedMinutes} min
                </span>
              </div>

              <div className="space-y-4">
                {BUSINESS_FINAL_TEST.questions.map((q, idx) => {
                  const chosen = finalAnswers[q.id];
                  const gradedRow = finalResult?.perQuestion.find((r) => r.question.id === q.id);
                  return (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-sm font-medium world-text leading-relaxed">
                          <span className="font-mono text-xs world-text-soft mr-2">
                            {idx + 1}.
                          </span>
                          {q.prompt}
                        </div>
                        <span className="text-[11px] world-text-soft shrink-0">{q.conceptTag}</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, optIdx) => (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() =>
                              setFinalAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className={`text-left px-3 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer flex items-start gap-2 ${
                              chosen === optIdx
                                ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] world-text font-medium'
                                : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] world-text-muted hover:text-[var(--world-text)]'
                            }`}
                          >
                            <span className="font-mono shrink-0">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            <span>{opt}</span>
                          </button>
                        ))}
                      </div>

                      {gradedRow && (
                        <div className="pt-2 border-t border-[var(--world-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div>
                            <span
                              className="font-semibold"
                              style={{
                                color: gradedRow.isCorrect
                                  ? 'var(--accent-sage)'
                                  : 'var(--accent-earth)',
                              }}
                            >
                              {gradedRow.isCorrect
                                ? 'Correct'
                                : `Review Needed — Correct Answer: ${String.fromCharCode(65 + q.correctIndex)}`}
                            </span>
                            <p className="world-text-muted mt-0.5">{q.explanation}</p>
                          </div>
                          {!gradedRow.isCorrect && (
                            <button
                              type="button"
                              onClick={() => handleAskAstraAboutBusinessMistake(q)}
                              className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] shrink-0 cursor-pointer"
                            >
                              <MessageCircle className="w-3 h-3 text-[var(--accent-primary)]" />
                              Ask Astra
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGradeFinalTest}
                    className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
                  >
                    <Award className="w-4 h-4" />
                    Submit Final Test &amp; Verify Mastery
                  </button>
                  {finalResult && (
                    <button
                      type="button"
                      onClick={() => {
                        setFinalAnswers({});
                        setFinalResult(null);
                        setFinalSavedMessage(null);
                      }}
                      className="world-btn-soft inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Retake Final Test
                    </button>
                  )}
                </div>

                {finalResult && (
                  <div className="text-xs font-mono tabular-nums world-text">
                    Final Score:{' '}
                    <strong>
                      {finalResult.correctCount}/{finalResult.totalQuestions} ({finalResult.accuracyPct}%)
                    </strong>
                  </div>
                )}
              </div>

              {finalSavedMessage && (
                <div
                  className="p-3 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] text-xs"
                  style={{ color: 'var(--accent-sage)' }}
                >
                  {finalSavedMessage}
                </div>
              )}
            </div>

            {/* Verified Business Mastery Records Ledger */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-serif-display text-lg font-semibold world-text">
                  Verified Business Mastery Records ({verifiedBusinessRecords.length})
                </h3>
                <button
                  type="button"
                  onClick={() => navigateTo('overview')}
                  className="text-xs font-medium hover:underline cursor-pointer"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  View in Home Hub Analytics →
                </button>
              </div>

              {verifiedBusinessRecords.length === 0 ? (
                <EmptySanctuary
                  title="No verified Business Academy records yet"
                  description="Complete an interactive lesson exercise, pathway quiz, unit assessment, or Final Test to log real mastery evidence."
                />
              ) : (
                <div className="divide-y divide-[var(--world-border)] world-inset px-4">
                  {verifiedBusinessRecords.slice(0, 10).map((rec) => (
                    <div
                      key={rec.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold world-text truncate">{rec.title}</div>
                        <div className="text-[11px] world-text-muted mt-0.5">
                          {rec.activityDate} · {EVIDENCE_STATUS_LABELS[rec.status]}
                          {rec.assessment && rec.assessment.totalQuestions > 0
                            ? ` · ${rec.assessment.correctCount}/${rec.assessment.totalQuestions} (${Math.round(
                                (rec.assessment.correctCount / rec.assessment.totalQuestions) * 100
                              )}%)`
                            : ''}
                        </div>
                      </div>
                      <div className="font-mono tabular-nums text-[11px] world-text-soft shrink-0">
                        {rec.durationMinutes ? `${rec.durationMinutes} min` : '—'} · +{rec.xpAwarded} XP
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================
            TAB 5: AI PDF/TEXT LESSON GENERATOR + SAVED BUSINESS NOTES
           ================================================================ */}
        {activeTab === 'notes_upload' && (
          <div className="space-y-6 motion-tab-enter">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* AI PDF & Text Lesson Generator */}
              <div className="lg:col-span-7 world-inset p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--accent-primary)' }}>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>AI Microlearning Course Generator</span>
                    </div>
                    <h3 className="font-serif-display text-lg font-semibold world-text mt-0.5">
                      Upload PDF or Business Text to Generate New Lessons
                    </h3>
                    <p className="text-xs world-text-muted mt-0.5">
                      Upload a business case study PDF, syllabus, textbook excerpt (`.pdf`, `.txt`, `.md`), or paste notes below. Gemini generates interactive micro-lessons, practical examples, flashcards, and a scored quiz tailored to{' '}
                      <strong className="world-text">{activePathway.title}</strong>.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleGenerateAiLessons} className="space-y-3 text-xs">
                  <label className="flex items-center justify-center gap-2 p-4 rounded-xl border border-dashed border-[var(--world-border-strong)] bg-[var(--world-surface)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer">
                    <Upload className="w-4 h-4 text-[var(--accent-primary)]" />
                    <span className="font-medium world-text">
                      {uploadFileName
                        ? `Loaded: ${uploadFileName} ${uploadPdfBase64 ? '(PDF ready for AI)' : '(Text loaded)'}`
                        : 'Upload PDF (.pdf) or Text Notes (.txt, .md)'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.txt,.md,.markdown"
                      onChange={handleFileUploadChange}
                      className="sr-only"
                    />
                  </label>

                  <input
                    type="text"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="Module Title (e.g., Unit Economics Case Study, Pricing Strategy Notes)"
                    className="world-input w-full px-3 py-2"
                  />

                  <textarea
                    rows={5}
                    value={uploadText}
                    onChange={(e) => setUploadText(e.target.value)}
                    placeholder="Or paste business article excerpts, lecture notes, startup case study text, or financial statements..."
                    className="world-input w-full p-3"
                  />

                  {generationError && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl bg-[var(--world-surface)] border border-[var(--accent-earth)] text-xs"
                      style={{ color: 'var(--accent-earth)' }}
                    >
                      {generationError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isGeneratingModule}
                    className="world-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium w-full disabled:opacity-60 cursor-pointer"
                  >
                    {isGeneratingModule ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Generating Business Lessons, Flashcards &amp; Quiz...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Generate Interactive Business Module
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Saved Business Notes & Resources Composer */}
              <div className="lg:col-span-5 world-inset p-5 space-y-4">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-medium world-text-soft">
                    <NotebookPen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>Saved to IndexedDB Vault</span>
                  </div>
                  <h3 className="font-serif-display text-lg font-semibold world-text mt-0.5">
                    Save Business Note or Resource
                  </h3>
                </div>

                <form onSubmit={handleSaveBusinessNote} className="space-y-3 text-xs">
                  <input
                    type="text"
                    required
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="Note or Resource Title *"
                    className="world-input w-full px-3 py-2"
                  />
                  <input
                    type="url"
                    value={noteResourceUrl}
                    onChange={(e) => setNoteResourceUrl(e.target.value)}
                    placeholder="Resource / Article URL (optional)"
                    className="world-input w-full px-3 py-2"
                  />
                  <textarea
                    rows={4}
                    required
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Record business models, customer interview insights, unit-economics formulas, or opportunity deadlines..."
                    className="world-input w-full p-3"
                  />
                  <button
                    type="submit"
                    className="world-btn-soft w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Save Note for {activePathway.shortTitle}
                  </button>
                </form>

                {/* Saved Notes List */}
                <div className="pt-3 border-t border-[var(--world-border)] space-y-2 max-h-56 overflow-y-auto">
                  {savedBusinessNotes.length === 0 ? (
                    <p className="text-[11px] world-text-soft">
                      No saved Business Academy notes yet.
                    </p>
                  ) : (
                    savedBusinessNotes.map((note) => (
                      <div
                        key={note.id}
                        className="p-3 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] text-xs space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-semibold world-text">{note.title}</div>
                          <button
                            type="button"
                            onClick={() => deleteJournalEntry(note.id)}
                            className="world-text-soft hover:text-[var(--accent-earth)] cursor-pointer"
                            aria-label={`Delete note ${note.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="world-text-muted text-[11px] leading-relaxed">{note.body}</p>
                        <div className="flex items-center justify-between text-[10px] world-text-soft">
                          <span>
                            {note.subject || 'Business'} · {note.date}
                          </span>
                          {note.sourceUrl && (
                            <a
                              href={note.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="hover:underline"
                              style={{ color: 'var(--accent-primary)' }}
                            >
                              Link ↗
                            </a>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Generated AI Custom Modules Viewer */}
            {customModules.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-[var(--world-border)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif-display text-lg font-semibold world-text">
                    Your Generated Business Microlearning Modules ({customModules.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {customModules.map((mod) => (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => {
                          setActiveCustomModuleId(mod.id);
                          setCustomQuizAnswers({});
                          setCustomQuizOutcome(null);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                          activeCustomModule?.id === mod.id
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)] border-[var(--accent-primary)]'
                            : 'world-btn-soft'
                        }`}
                      >
                        {mod.title}
                      </button>
                    ))}
                  </div>
                </div>

                {activeCustomModule && (
                  <div className="world-inset p-5 space-y-5 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--world-border)]">
                      <div>
                        <div className="text-[11px] world-text-soft">
                          Source: {activeCustomModule.sourceFileName} ({activeCustomModule.sourceKind.toUpperCase()}) · Generated{' '}
                          {activeCustomModule.createdAt.slice(0, 10)}
                        </div>
                        <h4 className="font-serif-display text-lg font-semibold world-text mt-0.5">
                          {activeCustomModule.title}
                        </h4>
                        <p className="world-text-muted mt-1">{activeCustomModule.summary}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = customModules.filter((m) => m.id !== activeCustomModule.id);
                          setCustomModules(next);
                          saveCustomModules(next);
                          setActiveCustomModuleId(next[0]?.id ?? null);
                        }}
                        className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>

                    {/* Generated Lessons */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {activeCustomModule.lessons.map((l) => (
                        <div
                          key={l.id}
                          className="p-4 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] space-y-2"
                        >
                          <div className="font-semibold world-text text-sm">{l.title}</div>
                          <div className="text-[11px] world-text-soft">
                            {l.conceptTag} · ~{l.estimatedMinutes} min
                          </div>
                          <p className="world-text font-medium">{l.coreIdea}</p>
                          {l.explanation.map((p, i) => (
                            <p key={i} className="world-text-muted leading-relaxed">
                              {p}
                            </p>
                          ))}
                          <div className="pt-2 border-t border-[var(--world-border)]">
                            <span className="font-semibold world-text">Example: </span>
                            <span className="world-text-muted">
                              {l.practicalExample.scenario} {l.practicalExample.takeaway}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Generated Flashcards */}
                    {activeCustomModule.flashcards.length > 0 && (
                      <div className="space-y-2">
                        <div className="font-semibold world-text flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                          <span>Generated Flashcards</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {activeCustomModule.flashcards.map((fc) => (
                            <div
                              key={fc.id}
                              className="p-3 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] space-y-1"
                            >
                              <div className="font-semibold world-text">{fc.front}</div>
                              <div className="world-text-muted leading-relaxed">{fc.back}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Generated Interactive Quiz */}
                    {activeCustomModule.quizQuestions.length > 0 && (
                      <div className="space-y-3 pt-2 border-t border-[var(--world-border)]">
                        <div className="font-semibold world-text flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                          <span>Generated Interactive Quiz</span>
                        </div>
                        {activeCustomModule.quizQuestions.map((q, idx) => {
                          const gradedRow = customQuizOutcome?.perQuestion.find(
                            (r) => r.question.id === q.id
                          );
                          return (
                            <div
                              key={q.id}
                              className="p-3.5 rounded-xl bg-[var(--world-surface)] border border-[var(--world-border)] space-y-2"
                            >
                              <div className="font-medium world-text">
                                {idx + 1}. {q.prompt}
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {q.options.map((opt, optIdx) => (
                                  <button
                                    key={optIdx}
                                    type="button"
                                    onClick={() =>
                                      setCustomQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                    }
                                    className={`text-left px-3 py-2 rounded-lg border cursor-pointer ${
                                      customQuizAnswers[q.id] === optIdx
                                        ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] world-text font-medium'
                                        : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] world-text-muted'
                                    }`}
                                  >
                                    {String.fromCharCode(65 + optIdx)}. {opt}
                                  </button>
                                ))}
                              </div>
                              {gradedRow && (
                                <div className="pt-1.5 text-[11px]">
                                  <span
                                    className="font-semibold"
                                    style={{
                                      color: gradedRow.isCorrect
                                        ? 'var(--accent-sage)'
                                        : 'var(--accent-earth)',
                                    }}
                                  >
                                    {gradedRow.isCorrect
                                      ? 'Correct'
                                      : `Correct Answer: ${String.fromCharCode(65 + q.correctIndex)}`}
                                  </span>{' '}
                                  — <span className="world-text-muted">{q.explanation}</span>
                                </div>
                              )}
                            </div>
                          );
                        })}

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={handleGradeCustomModuleQuiz}
                            className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
                          >
                            <GraduationCap className="w-4 h-4" />
                            Grade &amp; Save Custom Quiz
                          </button>
                          {customQuizOutcome && (
                            <span className="font-mono tabular-nums font-semibold world-text">
                              Result: {customQuizOutcome.correctCount}/
                              {customQuizOutcome.totalQuestions} ({customQuizOutcome.accuracyPct}%)
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {showUniversalUploadModal && (
        <UniversalStudyUploadManager
          asModal
          defaultPathwayId="business_academy"
          onClose={() => setShowUniversalUploadModal(false)}
          onCourseGenerated={(course) => {
            setShowUniversalUploadModal(false);
            notify({
              kind: 'success',
              title: 'Business Study Course Ready',
              detail: `"${course.title}" saved to your Study Vault & Adaptive Learning Studio.`,
            });
          }}
        />
      )}
    </div>
  );
}
